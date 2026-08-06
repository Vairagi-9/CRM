import {
  Contact,
  ContactAssigneeSummary,
  ContactFilters,
  ContactSummary,
  ContactType,
  MyContactSource,
} from "../types/contact.types";
import type { CreateCompanyPayload } from "../types/company.types";
import {
  DEFAULT_CONTACT_TYPE,
  isMyContactType,
  normalizeContactType,
} from "../utils/contactType";

const ALLOWED_SORT_COLUMNS = new Set([
  "created_at",
  "updated_at",
  "name",
  "first_name",
  "assigned_at",
]);
const CACHE_TTL = 150;
const CONTACT_CACHE_VERSION = "v5";
const DEFAULT_CONTACT_STATUS = "new";

interface QueryResultRow {
  [key: string]: unknown;
}

interface DatabaseLike {
  beginTransaction: () => Promise<any>;
  commitTransaction: (transaction: any) => Promise<void>;
  rollbackTransaction: (transaction: any) => Promise<void>;
  query: <T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
    transaction?: any,
  ) => Promise<{ rows: T[]; rowCount?: number | null }>;
}

interface ContactModelDependencies {
  Database: DatabaseLike;
  uuidv7: () => string;
  companyModel: {
    findOrCreate: (
      payload: CreateCompanyPayload,
      transaction?: any,
    ) => Promise<{ id: string; name: string } | null>;
  };
  cacheGet: (key: string) => Promise<any>;
  cacheSet: (key: string, value: any, ttl?: number) => Promise<void>;
  cacheDel: (key: string) => Promise<void>;
  cacheDelByPattern: (pattern: string) => Promise<void>;
}

type MetadataValue =
  | Record<string, unknown>
  | Array<Record<string, unknown>>
  | null;

interface ColumnExistsRow extends QueryResultRow {
  exists: boolean;
}

interface ContactTableConfig {
  type: ContactType;
  tableName: "contacts" | "my_contacts";
  nameColumn: "first_name" | "name";
  notesColumn: "description" | "notes";
  emailsColumn: "emails" | "email";
  phonesColumn: "phone_numbers" | "phone_no";
  pinColumn: "pin_code" | "pin";
  statusColumn: "status" | null;
  sourceColumn: "source" | null;
  supportsAssignment: boolean;
  baseWhereClause: string;
}

const getContactTableConfig = (
  contactType: ContactType = DEFAULT_CONTACT_TYPE,
): ContactTableConfig =>
  isMyContactType(contactType)
    ? {
        type: "my_contact",
        tableName: "my_contacts",
        nameColumn: "name",
        notesColumn: "notes",
        emailsColumn: "email",
        phonesColumn: "phone_no",
        pinColumn: "pin",
        statusColumn: null,
        sourceColumn: "source",
        supportsAssignment: false,
        baseWhereClause: "c.deleted_at IS NULL",
      }
    : {
        type: "organization",
        tableName: "contacts",
        nameColumn: "name",
        notesColumn: "notes",
        emailsColumn: "emails",
        phonesColumn: "phone_numbers",
        pinColumn: "pin_code",
        statusColumn: null,
        sourceColumn: "source",
        supportsAssignment: true,
        baseWhereClause: "",
      };

const makeContactModel = ({
  Database,
  uuidv7,
  companyModel,
  cacheGet,
  cacheSet,
  cacheDel,
  cacheDelByPattern,
}: ContactModelDependencies) => {
  const columnExistsCache = new Map<string, boolean>();
  const resolvedConfigCache = new Map<string, Promise<ContactTableConfig>>();

  const getUserDisplayNameSelect = (alias: string, output: string) =>
    `COALESCE(
      NULLIF(BTRIM(${alias}.full_name), ''),
      NULLIF(BTRIM(CONCAT_WS(' ', ${alias}.first_name, ${alias}.last_name)), ''),
      ${alias}.email
    ) AS ${output}`;

  const getUserDisplayNameExpression = (alias: string) =>
    `COALESCE(
      NULLIF(BTRIM(${alias}.full_name), ''),
      NULLIF(BTRIM(CONCAT_WS(' ', ${alias}.first_name, ${alias}.last_name)), ''),
      ${alias}.email,
      ''
    )`;

  const getTaskAssignmentJoin = (
    config: ContactTableConfig,
    contactAlias: string,
  ) =>
    config.supportsAssignment
      ? `LEFT JOIN LATERAL (
          SELECT
            t.assigned_to,
            t.created_by AS assigned_by,
            t.created_at AS assigned_at
          FROM tasks t
          WHERE ${contactAlias}.id = ANY(COALESCE(t.contact_ids, ARRAY[]::uuid[]))
          ORDER BY t.created_at DESC NULLS LAST, t.updated_at DESC NULLS LAST, t.id DESC
          LIMIT 1
        ) task_assignment ON TRUE`
      : "";

  const getResolvedAssignmentExpression = (
    config: ContactTableConfig,
    column: "assigned_to" | "assigned_by" | "assigned_at",
  ) =>
    config.supportsAssignment
      ? `COALESCE(task_assignment.${column}, c.${column})`
      : `NULL`;

  const hasColumn = async (tableName: string, columnName: string) => {
    const cacheKey = `${tableName}.${columnName}`;
    const cached = columnExistsCache.get(cacheKey);
    if (cached !== undefined) {
      return cached;
    }

    const result = await Database.query<ColumnExistsRow>(
      `SELECT EXISTS (
         SELECT 1
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = $1
           AND column_name = $2
       ) AS exists`,
      [tableName, columnName],
    );

    const exists = Boolean(result.rows[0]?.exists);
    columnExistsCache.set(cacheKey, exists);
    return exists;
  };

  const resolveContactTableConfig = async (
    contactType: ContactType = DEFAULT_CONTACT_TYPE,
  ): Promise<ContactTableConfig> => {
    const normalizedContactType = normalizeContactType(contactType);
    const cacheKey = normalizedContactType;
    const cached = resolvedConfigCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const configPromise = (async () => {
      const config = getContactTableConfig(normalizedContactType);
      if (config.type !== "organization") {
        return config;
      }

      const [hasName, hasNotes, hasPinCode, hasSource] = await Promise.all([
        hasColumn(config.tableName, "name"),
        hasColumn(config.tableName, "notes"),
        hasColumn(config.tableName, "pin_code"),
        hasColumn(config.tableName, "source"),
      ]);

      return {
        ...config,
        nameColumn: hasName ? "name" : "first_name",
        notesColumn: hasNotes ? "notes" : "description",
        pinColumn: hasPinCode ? "pin_code" : "pin",
        sourceColumn: hasSource ? "source" : null,
      } as ContactTableConfig;
    })();

    resolvedConfigCache.set(cacheKey, configPromise);
    return configPromise;
  };

  const buildLatestFollowUpJoin = async (
    config: ContactTableConfig,
    contactAlias: string,
    options: { includeNextFollowUpDate?: boolean } = {},
  ) => {
    const includeNextFollowUpDate = Boolean(options.includeNextFollowUpDate);
    const [hasContactType, hasMyContactId, hasNextFollowUpDate] = await Promise.all([
      hasColumn("follow_ups", "contact_type"),
      hasColumn("follow_ups", "my_contact_id"),
      includeNextFollowUpDate
        ? hasColumn("follow_ups", "next_follow_up_date")
        : Promise.resolve(false),
    ]);

    if (config.type === "my_contact" && !hasMyContactId) {
      return `LEFT JOIN LATERAL (
          SELECT
            NULL::text AS status,
            ${includeNextFollowUpDate ? "NULL::timestamptz AS next_follow_up_date" : "NULL::timestamptz AS ignored_next_follow_up_date"}
        ) latest_follow_up ON TRUE`;
    }

    const selectColumns = [
      "f.status",
      includeNextFollowUpDate
        ? hasNextFollowUpDate
          ? "f.next_follow_up_date"
          : "NULL::timestamptz AS next_follow_up_date"
        : "NULL::timestamptz AS ignored_next_follow_up_date",
    ];

    const conditions =
      config.type === "my_contact"
        ? [`f.my_contact_id = ${contactAlias}.id`]
        : [`f.contact_id::text = ${contactAlias}.id::text`];

    if (hasContactType) {
      conditions.push(`f.contact_type = '${config.type}'`);
    }

    return `LEFT JOIN LATERAL (
          SELECT ${selectColumns.join(", ")}
          FROM follow_ups f
          WHERE ${conditions.join(" AND ")}
          ORDER BY f.created_at DESC, f.follow_up_date DESC NULLS LAST, f.id DESC
          LIMIT 1
        ) latest_follow_up ON TRUE`;
  };

  const hasStoredStatusColumn = async (config: ContactTableConfig) =>
    Boolean(config.statusColumn) &&
    await hasColumn(config.tableName, config.statusColumn as string);

  const getCurrentStatusExpression = (
    config: ContactTableConfig,
    hasStoredStatus: boolean,
  ) => "latest_follow_up.status";

  const getLatestFollowUpJoin = (
    config: ContactTableConfig,
    contactAlias: string,
  ) => buildLatestFollowUpJoin(config, contactAlias);

  const getLatestFollowUpSummaryJoin = (
    config: ContactTableConfig,
    contactAlias: string,
  ) => buildLatestFollowUpJoin(config, contactAlias, { includeNextFollowUpDate: true });

  const getSelectColumns = (
    config: ContactTableConfig,
    options: { hasStoredStatus?: boolean } = {},
  ) => `
      c.id,
      '${config.type}'::text AS contact_type,
      c.${config.nameColumn} AS contact_name,
      c.${config.notesColumn} AS contact_notes,
      c.company_id,
      comp.name AS company_name,
      COALESCE(c.${config.emailsColumn}, ARRAY[]::text[]) AS contact_emails,
      COALESCE(c.${config.phonesColumn}, ARRAY[]::text[]) AS contact_phone_numbers,
      c.designation,
      ${config.sourceColumn ? `c.${config.sourceColumn}` : `NULL::text`} AS source,
      c.metadata,
      ${config.type === "my_contact" ? "COALESCE(c.accessibility, ARRAY[]::uuid[])::text[]" : "NULL::text[]"} AS accessibility,
      c.city,
      c.state,
      c.${config.pinColumn} AS pin_code,
      ${config.supportsAssignment ? `${getResolvedAssignmentExpression(config, "assigned_to")}` : "NULL::uuid"} AS assigned_to,
      ${config.supportsAssignment ? `assigned_user.full_name` : "NULL::text"} AS assigned_to_name,
      ${config.supportsAssignment ? `${getResolvedAssignmentExpression(config, "assigned_by")}` : "NULL::uuid"} AS assigned_by,
      ${
        config.supportsAssignment
          ? `${getUserDisplayNameSelect("assigned_by_user", "assigned_by_name")}`
          : "NULL::text AS assigned_by_name"
      },
      ${config.supportsAssignment ? `${getResolvedAssignmentExpression(config, "assigned_at")}` : "NULL::timestamptz"} AS assigned_at,
      c.created_at,
      c.created_by,
      ${getUserDisplayNameSelect("created_user", "created_by_name")},
      created_user.email AS created_by_email,
      c.updated_at,
      c.updated_by,
      ${getUserDisplayNameSelect("updated_user", "updated_by_name")},
      ${getCurrentStatusExpression(config, Boolean(options.hasStoredStatus))} AS current_status
  `;

  const getCompanyPayload = (
    data: Record<string, unknown>,
    userId: string,
  ): CreateCompanyPayload => {
    const companyDetails = (data.company_details as {
      emails?: string[];
      phones?: string[];
      address?: CreateCompanyPayload["address"];
      website?: string;
    } | undefined) ?? {};

    return {
      name: String(data.company_name).trim(),
      emails: companyDetails.emails ?? (data.emails as string[] | undefined),
      phones: companyDetails.phones ?? (data.phone_numbers as string[] | undefined),
      address:
        companyDetails.address ??
        (data.address as CreateCompanyPayload["address"] | undefined),
      website: companyDetails.website,
      created_by: userId,
    };
  };

  const getInputName = (data: Record<string, unknown>) => {
    if (data.name === undefined && data.first_name === undefined) {
      return undefined;
    }

    const value = data.name ?? data.first_name;
    if (value === null) {
      return null;
    }

    return typeof value === "string" ? value : null;
  };

  const getInputNotes = (data: Record<string, unknown>) => {
    if (data.notes === undefined && data.description === undefined) {
      return undefined;
    }

    const value = data.notes ?? data.description;
    if (value === null) {
      return null;
    }

    return typeof value === "string" ? value : null;
  };

  const getInputMetadata = (
    data: Record<string, unknown>,
    contactType: ContactType,
  ): MetadataValue => {
    if (data.metadata === undefined) {
      return isMyContactType(contactType) ? {} : null;
    }

    if (data.metadata === null) {
      return isMyContactType(contactType) ? {} : null;
    }

    const parseVariantRows = (value: unknown): Array<Record<string, unknown>> => {
      if (typeof value !== "string") {
        return [];
      }

      const trimmed = value.trim();
      if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
        return [];
      }

      try {
        const parsed = JSON.parse(trimmed) as unknown;
        return Array.isArray(parsed)
          ? parsed.filter(
              (entry): entry is Record<string, unknown> =>
                Boolean(entry) && typeof entry === "object" && !Array.isArray(entry),
            )
          : [];
      } catch {
        return [];
      }
    };

    const normalizeMetadataValue = (value: unknown): MetadataValue => {
      const sortMetadataValue = (entryValue: unknown): unknown => {
        if (Array.isArray(entryValue)) {
          return entryValue.map(sortMetadataValue);
        }

        if (entryValue && typeof entryValue === "object") {
          return Object.keys(entryValue as Record<string, unknown>)
            .sort()
            .reduce<Record<string, unknown>>((acc, key) => {
              acc[key] = sortMetadataValue((entryValue as Record<string, unknown>)[key]);
              return acc;
            }, {});
        }

        return entryValue;
      };

      const dedupeRows = (rows: Array<Record<string, unknown>>) => {
        const seen = new Set<string>();

        return rows.filter((row) => {
          const cacheKey = JSON.stringify(sortMetadataValue(row));
          if (seen.has(cacheKey)) {
            return false;
          }
          seen.add(cacheKey);
          return true;
        });
      };

      if (Array.isArray(value)) {
        const normalizedRows = value.flatMap((entry) => {
          const normalizedEntry = normalizeMetadataValue(entry);
          return Array.isArray(normalizedEntry)
            ? normalizedEntry
            : normalizedEntry && typeof normalizedEntry === "object"
              ? [normalizedEntry]
              : [];
        });
        return dedupeRows(normalizedRows);
      }

      if (value && typeof value === "object") {
        const record = value as Record<string, unknown>;
        const { variants, ...rest } = record;
        const normalizedRecord = Object.fromEntries(
          Object.entries(rest).filter(([, entryValue]) => entryValue !== undefined),
        );
        const variantRows = parseVariantRows(variants);
        const hasBaseFields = Object.keys(normalizedRecord).length > 0;

        if (variantRows.length === 0) {
          return hasBaseFields ? normalizedRecord : null;
        }

        return dedupeRows(hasBaseFields ? [normalizedRecord, ...variantRows] : variantRows);
      }

      return isMyContactType(contactType) ? {} : null;
    };

    const normalizedMetadata = normalizeMetadataValue(data.metadata);
    if (normalizedMetadata === null) {
      return isMyContactType(contactType) ? {} : null;
    }

    return normalizedMetadata;
  };

  const getPersistedMetadataValue = (
    data: Record<string, unknown>,
    contactType: ContactType,
  ): string | null => {
    const metadata = getInputMetadata(data, contactType);
    return metadata === null ? null : JSON.stringify(metadata);
  };

  const normalizeIdentityName = (value: unknown) =>
    typeof value === "string" ? value.trim().toLowerCase() : "";

  const parseLegacyVariantRows = (value: unknown): Array<Record<string, unknown>> => {
    if (typeof value !== "string") {
      return [];
    }

    const trimmed = value.trim();
    if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
      return [];
    }

    try {
      const parsed = JSON.parse(trimmed) as unknown;
      return Array.isArray(parsed)
        ? parsed.filter(
            (entry): entry is Record<string, unknown> =>
              Boolean(entry) && typeof entry === "object" && !Array.isArray(entry),
          )
        : [];
    } catch {
      return [];
    }
  };

  const normalizeMetadataRows = (value: unknown): Array<Record<string, unknown>> => {
    if (!value) return [];

    if (Array.isArray(value)) {
      return value.flatMap((entry) => normalizeMetadataRows(entry));
    }

    if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      const { variants, ...rest } = record;
      const legacyVariantRows = parseLegacyVariantRows(variants);
      const normalizedRecord = Object.fromEntries(
        Object.entries(rest).filter(([, entryValue]) => entryValue !== undefined),
      );
      const hasBaseFields = Object.keys(normalizedRecord).length > 0;

      if (legacyVariantRows.length === 0) {
        return hasBaseFields ? [normalizedRecord] : [];
      }

      return hasBaseFields ? [normalizedRecord, ...legacyVariantRows] : legacyVariantRows;
    }

    return [];
  };

  const sortObject = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(sortObject);
    }

    if (value && typeof value === "object") {
      return Object.keys(value as Record<string, unknown>)
        .sort()
        .reduce<Record<string, unknown>>((acc, key) => {
          acc[key] = sortObject((value as Record<string, unknown>)[key]);
          return acc;
        }, {});
    }

    return value;
  };

  const stringifyStable = (value: unknown) => JSON.stringify(sortObject(value));

  const mergeMetadataRows = (
    existingMetadata: unknown,
    incomingMetadata: unknown,
    contactType: ContactType,
  ): MetadataValue => {
    const rows: Array<Record<string, unknown>> = [];
    const seen = new Set<string>();

    [...normalizeMetadataRows(existingMetadata), ...normalizeMetadataRows(incomingMetadata)]
      .forEach((entry) => {
        if (Object.keys(entry).length === 0) {
          return;
        }

        const cacheKey = stringifyStable(entry);
        if (seen.has(cacheKey)) {
          return;
        }

        seen.add(cacheKey);
        rows.push(entry);
      });

    if (rows.length === 0) {
      return isMyContactType(contactType) ? {} : null;
    }

    return rows.length === 1 ? rows[0] : rows;
  };

  const getInputSource = (
    data: Record<string, unknown>,
  ): MyContactSource | null | undefined => {
    if (data.source === undefined) {
      return undefined;
    }

    if (data.source === null) {
      return null;
    }

    return data.source === "file" || data.source === "form"
      ? data.source
      : null;
  };

  const mapContact = (row: QueryResultRow): Contact => {
    const name =
      typeof row.contact_name === "string"
        ? row.contact_name
        : typeof row.name === "string"
          ? row.name
          : null;
    const notes =
      typeof row.contact_notes === "string"
        ? row.contact_notes
        : row.contact_notes === null
          ? null
          : typeof row.notes === "string"
            ? row.notes
            : row.notes === null
              ? null
              : null;
    const city = row.city as string | undefined;
    const state = row.state as string | undefined;
    const pin_code = row.pin_code as string | undefined;
    const emails = Array.isArray(row.contact_emails)
      ? row.contact_emails.filter((value): value is string => typeof value === "string")
      : Array.isArray(row.emails)
        ? row.emails.filter((value): value is string => typeof value === "string")
        : [];
    const phone_numbers = Array.isArray(row.contact_phone_numbers)
      ? row.contact_phone_numbers.filter((value): value is string => typeof value === "string")
      : Array.isArray(row.phone_numbers)
        ? row.phone_numbers.filter((value): value is string => typeof value === "string")
        : [];
    const address =
      city !== undefined || state !== undefined || pin_code !== undefined
        ? { city, state, pin_code }
        : null;
    const normalizedMetadataRows = normalizeMetadataRows(row.metadata);
    const metadata =
      row.metadata === null
        ? null
        : normalizedMetadataRows.length === 0
          ? row.metadata
          : normalizedMetadataRows.length === 1
            ? normalizedMetadataRows[0]
            : normalizedMetadataRows;
    return {
      ...row,
      name,
      notes,
      emails,
      phone_numbers,
      address,
      metadata,
    } as any;
  };

  const getCacheKey = (prefix: string, contactType: ContactType, value: string) =>
    `${prefix}:${CONTACT_CACHE_VERSION}:${contactType}:${value}`;

  const getFindByIdQuery = async (config: ContactTableConfig) => {
    const hasStoredStatus = await hasStoredStatusColumn(config);
    const latestFollowUpJoin = hasStoredStatus
      ? ""
      : await getLatestFollowUpJoin(config, "c");

    return `
      SELECT
        ${getSelectColumns(config, { hasStoredStatus })}
      FROM ${config.tableName} c
      LEFT JOIN companies comp ON comp.id = c.company_id
      ${latestFollowUpJoin}
      ${getTaskAssignmentJoin(config, "c")}
      ${config.supportsAssignment ? `LEFT JOIN users assigned_user ON assigned_user.id = ${getResolvedAssignmentExpression(config, "assigned_to")}` : ""}
      ${config.supportsAssignment ? `LEFT JOIN users assigned_by_user ON assigned_by_user.id = ${getResolvedAssignmentExpression(config, "assigned_by")}` : ""}
      LEFT JOIN users created_user ON created_user.id = c.created_by
      LEFT JOIN users updated_user ON updated_user.id = c.updated_by
      WHERE c.id = $1
      ${config.baseWhereClause ? `AND ${config.baseWhereClause}` : ""}
  `;
  };

  const findById = async (
    id: string,
    contactType: ContactType = DEFAULT_CONTACT_TYPE,
  ): Promise<Contact | null> => {
    const normalizedContactType = normalizeContactType(contactType);
    const config = await resolveContactTableConfig(normalizedContactType);
    const cacheKey = getCacheKey("contact", normalizedContactType, id);
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return cached as Contact;
    }

    const result = await Database.query(
      await getFindByIdQuery(config),
      [id],
    );

    if (!result.rows[0]) {
      return null;
    }

    const contact = mapContact(result.rows[0]);
    await cacheSet(cacheKey, contact, CACHE_TTL);
    return contact;
  };

  const findByAnyEmail = async (
    emails: string[],
    contactType: ContactType = DEFAULT_CONTACT_TYPE,
    ownerUserId?: string,
    excludeContactId?: string,
  ): Promise<{ id: string } | null> => {
    if (emails.length === 0) {
      return null;
    }

    const normalizedContactType = normalizeContactType(contactType);
    const config = await resolveContactTableConfig(normalizedContactType);
    const values: unknown[] = [emails];
    let nextParamIndex = 2;
    const ownerClause =
      config.type === "my_contact" && ownerUserId
        ? ` AND c.created_by = $${nextParamIndex++}`
        : "";
    const excludeContactClause = excludeContactId
      ? ` AND c.id <> $${nextParamIndex}`
      : "";
    const result = await Database.query<{ id: string }>(
      `SELECT id
       FROM ${config.tableName} c
       WHERE EXISTS (
         SELECT 1
         FROM unnest(COALESCE(c.${config.emailsColumn}, ARRAY[]::text[])) AS existing_email
         WHERE LOWER(BTRIM(existing_email)) = ANY($1::text[])
       )
       ${ownerClause}
       ${excludeContactClause}
       ${config.baseWhereClause ? `AND ${config.baseWhereClause}` : ""}
       LIMIT 1`,
      [
        ...values,
        ...(ownerClause ? [ownerUserId] : []),
        ...(excludeContactId ? [excludeContactId] : []),
      ],
    );

    return result.rows[0] ?? null;
  };

  const findByAnyPhoneNumber = async (
    phoneNumbers: string[],
    contactType: ContactType = DEFAULT_CONTACT_TYPE,
    ownerUserId?: string,
    excludeContactId?: string,
  ): Promise<{ id: string } | null> => {
    if (phoneNumbers.length === 0) {
      return null;
    }

    const normalizedContactType = normalizeContactType(contactType);
    const config = await resolveContactTableConfig(normalizedContactType);
    const values: unknown[] = [phoneNumbers];
    let nextParamIndex = 2;
    const ownerClause =
      config.type === "my_contact" && ownerUserId
        ? ` AND c.created_by = $${nextParamIndex++}`
        : "";
    const excludeContactClause = excludeContactId
      ? ` AND c.id <> $${nextParamIndex}`
      : "";
    const result = await Database.query<{ id: string }>(
      `SELECT id
       FROM ${config.tableName} c
       WHERE EXISTS (
         SELECT 1
         FROM unnest(COALESCE(c.${config.phonesColumn}, ARRAY[]::text[])) AS existing_phone
         WHERE BTRIM(existing_phone) = ANY($1::text[])
       )
       ${ownerClause}
       ${excludeContactClause}
       ${config.baseWhereClause ? `AND ${config.baseWhereClause}` : ""}
       LIMIT 1`,
      [
        ...values,
        ...(ownerClause ? [ownerUserId] : []),
        ...(excludeContactId ? [excludeContactId] : []),
      ],
    );

    return result.rows[0] ?? null;
  };

  const findAllByAnyEmailOrPhoneNumber = async (
    emails: string[],
    phoneNumbers: string[],
    contactType: ContactType = DEFAULT_CONTACT_TYPE,
    ownerUserId?: string,
  ): Promise<Contact[]> => {
    const normalizedEmails = emails
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);
    const normalizedPhones = phoneNumbers
      .map((phone) => phone.trim())
      .filter(Boolean);

    if (normalizedEmails.length === 0 && normalizedPhones.length === 0) {
      return [];
    }

    const normalizedContactType = normalizeContactType(contactType);
    const config = await resolveContactTableConfig(normalizedContactType);
    const hasStoredStatus = await hasStoredStatusColumn(config);
    const latestFollowUpJoin = hasStoredStatus
      ? ""
      : await getLatestFollowUpJoin(config, "c");
    let nextParamIndex = 3;
    const ownerClause =
      config.type === "my_contact" && ownerUserId
        ? ` AND c.created_by = $${nextParamIndex++}`
        : "";

    const result = await Database.query<QueryResultRow>(
      `SELECT
         ${getSelectColumns(config, { hasStoredStatus })}
       FROM ${config.tableName} c
       LEFT JOIN companies comp ON comp.id = c.company_id
       ${latestFollowUpJoin}
       ${getTaskAssignmentJoin(config, "c")}
       ${config.supportsAssignment ? `LEFT JOIN users assigned_user ON assigned_user.id = ${getResolvedAssignmentExpression(config, "assigned_to")}` : ""}
       ${config.supportsAssignment ? `LEFT JOIN users assigned_by_user ON assigned_by_user.id = ${getResolvedAssignmentExpression(config, "assigned_by")}` : ""}
       LEFT JOIN users created_user ON created_user.id = c.created_by
       LEFT JOIN users updated_user ON updated_user.id = c.updated_by
       WHERE (
         EXISTS (
           SELECT 1
           FROM unnest(COALESCE(c.${config.emailsColumn}, ARRAY[]::text[])) AS existing_email
           WHERE LOWER(BTRIM(existing_email)) = ANY($1::text[])
         )
         OR EXISTS (
           SELECT 1
           FROM unnest(COALESCE(c.${config.phonesColumn}, ARRAY[]::text[])) AS existing_phone
           WHERE BTRIM(existing_phone) = ANY($2::text[])
         )
       )
       ${ownerClause}
       ${config.baseWhereClause ? `AND ${config.baseWhereClause}` : ""}
       ORDER BY c.updated_at DESC NULLS LAST, c.created_at DESC NULLS LAST`,
      [
        normalizedEmails,
        normalizedPhones,
        ...(ownerClause ? [ownerUserId] : []),
      ],
    );

    return result.rows.map(mapContact);
  };

  const findDuplicateByIdentity = async ({
    name,
    emails,
    phoneNumbers,
    contactType = DEFAULT_CONTACT_TYPE,
    ownerUserId,
    excludeContactId,
  }: {
    name?: string | null;
    emails?: string[];
    phoneNumbers?: string[];
    contactType?: ContactType;
    ownerUserId?: string;
    excludeContactId?: string;
  }): Promise<{ id: string; metadata?: unknown; source?: MyContactSource | null } | null> => {
    const normalizedName = normalizeIdentityName(name);
    const normalizedEmails = (emails ?? [])
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);
    const normalizedPhones = (phoneNumbers ?? [])
      .map((phone) => phone.trim())
      .filter(Boolean);

    if (!normalizedName || normalizedEmails.length === 0 || normalizedPhones.length === 0) {
      return null;
    }

    const normalizedContactType = normalizeContactType(contactType);
    const config = await resolveContactTableConfig(normalizedContactType);
    let nextParamIndex = 4;
    const ownerClause =
      config.type === "my_contact" && ownerUserId
        ? ` AND c.created_by = $${nextParamIndex++}`
        : "";
    const excludeClause = excludeContactId
      ? ` AND c.id <> $${nextParamIndex}`
      : "";

    const result = await Database.query<{ id: string; metadata?: unknown; source?: MyContactSource | null }>(
      `SELECT
         c.id,
         c.metadata,
         ${config.sourceColumn ? `c.${config.sourceColumn}` : "NULL::text"} AS source
       FROM ${config.tableName} c
       WHERE LOWER(BTRIM(COALESCE(c.${config.nameColumn}, ''))) = $1
         AND EXISTS (
           SELECT 1
           FROM unnest(COALESCE(c.${config.emailsColumn}, ARRAY[]::text[])) AS existing_email
           WHERE LOWER(BTRIM(existing_email)) = ANY($2::text[])
         )
         AND EXISTS (
           SELECT 1
           FROM unnest(COALESCE(c.${config.phonesColumn}, ARRAY[]::text[])) AS existing_phone
           WHERE BTRIM(existing_phone) = ANY($3::text[])
         )
       ${ownerClause}
       ${excludeClause}
       ${config.baseWhereClause ? `AND ${config.baseWhereClause}` : ""}
       ORDER BY c.updated_at DESC NULLS LAST, c.created_at DESC NULLS LAST
       LIMIT 1`,
      [
        normalizedName,
        normalizedEmails,
        normalizedPhones,
        ...(ownerClause ? [ownerUserId] : []),
        ...(excludeContactId ? [excludeContactId] : []),
      ],
    );

    return result.rows[0] ?? null;
  };

  const create = async (data: Record<string, unknown>) => {
    const contactType = normalizeContactType(data.contact_type);
    const config = await resolveContactTableConfig(contactType);
    const transaction = await Database.beginTransaction();

    try {
      let companyId = data.company_id as string | undefined;

      if (!companyId && typeof data.company_name === "string" && data.company_name.trim()) {
        const company = await companyModel.findOrCreate(
          getCompanyPayload(data, String(data.created_by)),
          transaction,
        );

        companyId = company?.id as string | undefined;
      }

      const now = new Date();
      const id = uuidv7();
      const hasStoredStatus = await hasStoredStatusColumn(config);

      if (config.type === "my_contact") {
        const contactColumns = [
          "id",
          "name",
          "notes",
          "company_id",
          "email",
          "phone_no",
          "designation",
          "city",
          "state",
          "pin",
          "source",
          "metadata",
          "accessibility",
        ];
        const contactValues: unknown[] = [
          id,
          getInputName(data) ?? null,
          getInputNotes(data) ?? null,
          companyId ?? null,
          data.emails ?? [],
          data.phone_numbers ?? [],
          data.designation ?? null,
          (data.address as { city?: string } | undefined)?.city ?? null,
          (data.address as { state?: string } | undefined)?.state ?? null,
          (data.address as { pin_code?: string } | undefined)?.pin_code ?? null,
          getInputSource(data) ?? "form",
          getInputMetadata(data, contactType),
          Array.isArray(data.accessibility) ? data.accessibility : [],
        ];

        contactColumns.push("created_by", "created_at", "updated_by", "updated_at");
        contactValues.push(data.created_by, now, null, null);

        const result = await Database.query(
          `INSERT INTO my_contacts (${contactColumns.join(", ")})
          VALUES (${contactColumns.map((_, valueIndex) => `$${valueIndex + 1}`).join(",")})
          RETURNING id`,
          contactValues,
          transaction,
        );

        await Database.commitTransaction(transaction);
        await cacheDelByPattern("contacts:list:*");

        return findById(String(result.rows[0].id), contactType);
      }

      const contactColumns = [
        "id",
        config.nameColumn,
        config.notesColumn,
        "company_id",
        "emails",
        "phone_numbers",
        "designation",
        "metadata",
        "city",
        "state",
        config.pinColumn,
      ];
      const contactValues: unknown[] = [
        id,
        getInputName(data) ?? null,
        getInputNotes(data) ?? null,
        companyId ?? null,
        data.emails ?? [],
        data.phone_numbers ?? [],
        data.designation ?? null,
        getPersistedMetadataValue(data, contactType),
        (data.address as { city?: string } | undefined)?.city ?? null,
        (data.address as { state?: string } | undefined)?.state ?? null,
        (data.address as { pin_code?: string } | undefined)?.pin_code ?? null,
      ];

      if (config.sourceColumn) {
        contactColumns.push(config.sourceColumn);
        contactValues.push(getInputSource(data) ?? "form");
      }

      contactColumns.push("created_by", "created_at", "updated_by", "updated_at");
      contactValues.push(data.created_by, now, null, null);

      const result = await Database.query(
        `INSERT INTO contacts (${contactColumns.join(", ")})
        VALUES (${contactColumns.map((_, valueIndex) => `$${valueIndex + 1}`).join(",")})
        RETURNING id`,
        contactValues,
        transaction,
      );

      await Database.commitTransaction(transaction);
      await cacheDelByPattern("contacts:list:*");

      return findById(String(result.rows[0].id), contactType);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const update = async (id: string, data: Record<string, unknown>) => {
    const contactType = normalizeContactType(data.contact_type);
    const config = await resolveContactTableConfig(contactType);
    const transaction = await Database.beginTransaction();

    try {
      let companyId = data.company_id as string | undefined;

      if (!companyId && typeof data.company_name === "string" && data.company_name.trim()) {
        const company = await companyModel.findOrCreate(
          getCompanyPayload(data, String(data.updated_by)),
          transaction,
        );

        companyId = company?.id as string | undefined;
      }

      const fields: string[] = [];
      const values: unknown[] = [];
      let index = 1;

      const assignField = (column: string, value: unknown) => {
        fields.push(`${column} = $${index}`);
        values.push(value);
        index += 1;
      };

      const name = getInputName(data);
      const notes = getInputNotes(data);
      const source = getInputSource(data);
      const hasStoredStatus = await hasStoredStatusColumn(config);

      if (name !== undefined) assignField(config.nameColumn, name);
      if (notes !== undefined) assignField(config.notesColumn, notes);
      if (data.emails !== undefined) assignField(config.emailsColumn, data.emails);
      if (data.phone_numbers !== undefined) assignField(config.phonesColumn, data.phone_numbers);
      if (data.designation !== undefined) assignField("designation", data.designation);
      if (data.metadata !== undefined) {
        assignField("metadata", getPersistedMetadataValue(data, contactType));
      }
      if (config.type === "my_contact" && data.accessibility !== undefined) {
        assignField("accessibility", Array.isArray(data.accessibility) ? data.accessibility : []);
      }
      if (config.supportsAssignment && data.assigned_to !== undefined) {
        assignField("assigned_to", data.assigned_to);
      }
      if (config.supportsAssignment && data.assigned_by !== undefined) {
        assignField("assigned_by", data.assigned_by);
      }
      if (config.supportsAssignment && data.assigned_at !== undefined) {
        assignField("assigned_at", data.assigned_at);
      }
      if (config.sourceColumn && source !== undefined) {
        assignField(config.sourceColumn, source);
      }
      if (companyId !== undefined) assignField("company_id", companyId);

      const address = data.address as {
        city?: string | null;
        state?: string | null;
        pin_code?: string | null;
      } | undefined;

      if (address) {
        if (address.city !== undefined) assignField("city", address.city);
        if (address.state !== undefined) assignField("state", address.state);
        if (address.pin_code !== undefined) assignField(config.pinColumn, address.pin_code);
      }

      assignField("updated_by", data.updated_by);
      assignField("updated_at", new Date());

      values.push(id);

      const result = await Database.query(
        `UPDATE ${config.tableName}
         SET ${fields.join(", ")}
         WHERE id = $${index}
         ${config.baseWhereClause ? `AND ${config.baseWhereClause.replace(/c\./g, "")}` : ""}
         RETURNING id`,
        values,
        transaction,
      );

      await Database.commitTransaction(transaction);

      if (!result.rows[0]) {
        return null;
      }

      await cacheDel(getCacheKey("contact", contactType, id));
      await cacheDelByPattern("contacts:list:*");
      return findById(id, contactType);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const mergeDuplicateContact = async (id: string, data: Record<string, unknown>) => {
    const contactType = normalizeContactType(data.contact_type);
    const existingContact = await findById(id, contactType);

    if (!existingContact) {
      return null;
    }

    return update(id, {
      contact_type: contactType,
      metadata: mergeMetadataRows(
        existingContact.metadata,
        getInputMetadata(data, contactType),
        contactType,
      ),
      ...(data.source !== undefined ? { source: getInputSource(data) } : {}),
      updated_by: data.updated_by ?? data.created_by ?? existingContact.created_by,
    });
  };

  const syncStatus = async (
    id: string,
    contactType: ContactType = DEFAULT_CONTACT_TYPE,
  ) => {
    // Status sync functionality removed
    // Each entity (contacts, leads, file_contacts, follow-ups) maintains independent status
    // This function is kept for backward compatibility but does nothing
    const normalizedContactType = normalizeContactType(contactType);
    return findById(id, normalizedContactType);
  };

  const remove = async (
    id: string,
    contactType: ContactType = DEFAULT_CONTACT_TYPE,
  ) => {
    const normalizedContactType = normalizeContactType(contactType);
    const config = await resolveContactTableConfig(normalizedContactType);
    const result = await Database.query(
      `DELETE FROM ${config.tableName}
       WHERE id = $1
       RETURNING id`,
      [id],
    );

    if (!result.rows[0]) {
      return false;
    }

    await cacheDel(getCacheKey("contact", normalizedContactType, id));
    await cacheDelByPattern("contacts:list:*");
    return true;
  };

  const buildWhereClause = async (
    filters: Omit<ContactFilters, "page" | "limit" | "sortBy" | "sortOrder">,
  ) => {
    const contactType = normalizeContactType(filters.contact_type);
    const config = await resolveContactTableConfig(contactType);
    const hasStoredStatus = await hasStoredStatusColumn(config);
    const latestFollowUpJoin = hasStoredStatus
      ? ""
      : await getLatestFollowUpJoin(config, "c");
    const statusExpression = getCurrentStatusExpression(config, hasStoredStatus);
    const conditions: string[] = [];
    const values: unknown[] = [];
    let index = 1;

    if (config.baseWhereClause) {
      conditions.push(config.baseWhereClause);
    }

    const addUserNameFilter = (alias: string, rawValue?: string) => {
      const terms = String(rawValue ?? "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      if (!terms.length) {
        return;
      }

      const displayNameExpression = getUserDisplayNameExpression(alias);
      const termConditions = terms.map((term) => {
        const placeholder = `$${index}`;
        values.push(`%${term}%`);
        index += 1;

        return `(
          ${displayNameExpression} ILIKE ${placeholder}
          OR COALESCE(${alias}.first_name, '') ILIKE ${placeholder}
          OR COALESCE(${alias}.last_name, '') ILIKE ${placeholder}
          OR COALESCE(${alias}.email, '') ILIKE ${placeholder}
        )`;
      });

      conditions.push(
        termConditions.length === 1
          ? termConditions[0]
          : `(${termConditions.join(" AND ")})`,
      );
    };

    const normalizedSearch =
      typeof filters.search === "string" ? filters.search.trim() : "";

    if (normalizedSearch) {
      conditions.push(`(
        c.${config.nameColumn} ILIKE $${index}
        OR COALESCE(c.${config.notesColumn}, '') ILIKE $${index}
        OR COALESCE(c.designation, '') ILIKE $${index}
        OR COALESCE(c.city, '') ILIKE $${index}
        OR COALESCE(c.state, '') ILIKE $${index}
        OR COALESCE(${statusExpression}, '${DEFAULT_CONTACT_STATUS}') ILIKE $${index}
        OR COALESCE(comp.name, '') ILIKE $${index}
        OR EXISTS (
          SELECT 1
          FROM unnest(COALESCE(c.${config.emailsColumn}, ARRAY[]::text[])) AS email
          WHERE email ILIKE $${index}
        )
        OR EXISTS (
          SELECT 1
          FROM unnest(COALESCE(c.${config.phonesColumn}, ARRAY[]::text[])) AS phone
          WHERE phone ILIKE $${index}
        )
      )`);
      values.push(`%${normalizedSearch}%`);
      index += 1;
    }

    if (filters.company_id) {
      conditions.push(`c.company_id = $${index}`);
      values.push(filters.company_id);
      index += 1;
    }

    if (filters.company_name) {
      conditions.push(`comp.name ILIKE $${index}`);
      values.push(`%${filters.company_name}%`);
      index += 1;
    }

    if (filters.created_by_name) {
      addUserNameFilter("created_user", filters.created_by_name);
    }

    if (filters.updated_by_name) {
      addUserNameFilter("updated_user", filters.updated_by_name);
    }

    if (filters.assigned_to && config.supportsAssignment) {
      conditions.push(`${getResolvedAssignmentExpression(config, "assigned_to")} = $${index}`);
      values.push(filters.assigned_to);
      index += 1;
    }

    if (filters.designation) {
      conditions.push(`c.designation = $${index}`);
      values.push(filters.designation);
      index += 1;
    }

    if (filters.source && config.sourceColumn) {
      conditions.push(`c.${config.sourceColumn} = $${index}`);
      values.push(filters.source);
      index += 1;
    }

    const normalizedCity =
      typeof filters.city === "string" ? filters.city.trim() : "";

    if (normalizedCity) {
      conditions.push(`TRIM(COALESCE(c.city, '')) ILIKE $${index}`);
      values.push(normalizedCity);
      index += 1;
    }

    const normalizedState =
      typeof filters.state === "string" ? filters.state.trim() : "";

    if (normalizedState) {
      conditions.push(`TRIM(COALESCE(c.state, '')) ILIKE $${index}`);
      values.push(normalizedState);
      index += 1;
    }

    if (filters.created_by) {
      conditions.push(`c.created_by = $${index}`);
      values.push(filters.created_by);
      index += 1;
    }

    if (Array.isArray(filters.created_by_ids) && filters.created_by_ids.length > 0) {
      conditions.push(`c.created_by = ANY($${index}::uuid[])`);
      values.push(filters.created_by_ids);
      index += 1;
    }

    if (config.type === "my_contact" && filters.visible_to_user_id) {
      conditions.push(
        `(
          c.created_by = $${index}
          OR $${index}::uuid = ANY(COALESCE(c.accessibility, ARRAY[]::uuid[]))
          OR EXISTS (
            WITH RECURSIVE manager_chain AS (
              SELECT u.id, u.manager_id
              FROM users u
              WHERE u.id = c.created_by
              UNION ALL
              SELECT manager_user.id, manager_user.manager_id
              FROM users manager_user
              INNER JOIN manager_chain mc ON manager_user.id = mc.manager_id
            )
            SELECT 1
            FROM manager_chain
            WHERE id = $${index}
          )
        )`,
      );
      values.push(filters.visible_to_user_id);
      index += 1;
    }

    if (filters.updated_by) {
      conditions.push(`c.updated_by = $${index}`);
      values.push(filters.updated_by);
      index += 1;
    }

    if (filters.start_date) {
      conditions.push(`c.created_at >= $${index}`);
      values.push(filters.start_date);
      index += 1;
    }

    if (filters.end_date) {
      conditions.push(`c.created_at <= $${index}`);
      values.push(filters.end_date);
      index += 1;
    }

    if (filters.updated_at) {
      conditions.push(`DATE(c.updated_at) = DATE($${index})`);
      values.push(filters.updated_at);
      index += 1;
    }

    return {
      contactType,
      config,
      hasStoredStatus,
      latestFollowUpJoin,
      whereClause: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
      values,
      index,
    };
  };

  const findAll = async (filters: ContactFilters) => {
    const {
      contactType,
      config,
      whereClause,
      values,
      index,
      hasStoredStatus,
      latestFollowUpJoin,
    } = await buildWhereClause(filters);
    const sortBy = ALLOWED_SORT_COLUMNS.has(filters.sortBy ?? "")
      ? filters.sortBy
      : "created_at";
    const sortOrder = filters.sortOrder === "asc" ? "ASC" : "DESC";
    const sortExpression =
      sortBy === "assigned_at"
        ? config.supportsAssignment
          ? getResolvedAssignmentExpression(config, "assigned_at")
          : "c.created_at"
        : sortBy === "name" || sortBy === "first_name"
          ? `c.${config.nameColumn}`
          : `c.${sortBy}`;
    const limit = filters.limit ?? 10;
    const offset = ((filters.page ?? 1) - 1) * limit;
    const cacheKey = `contacts:list:${CONTACT_CACHE_VERSION}:${JSON.stringify({
      ...filters,
      contact_type: contactType,
      page: filters.page ?? 1,
      limit,
    })}`;
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return cached as { contacts: Contact[]; total: number };
    }

    const assignmentJoins = getTaskAssignmentJoin(config, "c");
    const assignedUserJoin = config.supportsAssignment
      ? `LEFT JOIN users assigned_user ON assigned_user.id = ${getResolvedAssignmentExpression(config, "assigned_to")}
         LEFT JOIN users assigned_by_user ON assigned_by_user.id = ${getResolvedAssignmentExpression(config, "assigned_by")}`
      : "";

    const [countResult, dataResult] = await Promise.all([
      Database.query<{ total: number }>(
        `SELECT COUNT(c.id)::int AS total
         FROM ${config.tableName} c
         LEFT JOIN companies comp ON comp.id = c.company_id
         ${latestFollowUpJoin}
         ${assignmentJoins}
         LEFT JOIN users created_user ON created_user.id = c.created_by
         LEFT JOIN users updated_user ON updated_user.id = c.updated_by
         ${whereClause}`,
        values,
      ),
      Database.query(
        `SELECT
          ${getSelectColumns(config, { hasStoredStatus })}
         FROM ${config.tableName} c
         LEFT JOIN companies comp ON comp.id = c.company_id
         ${latestFollowUpJoin}
         ${assignmentJoins}
         ${assignedUserJoin}
         LEFT JOIN users created_user ON created_user.id = c.created_by
         LEFT JOIN users updated_user ON updated_user.id = c.updated_by
         ${whereClause}
         ORDER BY ${sortExpression} ${sortOrder}
         LIMIT $${index} OFFSET $${index + 1}`,
        [...values, limit, offset],
      ),
    ]);

    const result = {
      contacts: dataResult.rows.map(mapContact),
      total: countResult.rows[0]?.total ?? 0,
    };

    await cacheSet(cacheKey, result, CACHE_TTL);
    return result;
  };

  const getCount = async (
    filters: Omit<ContactFilters, "page" | "limit" | "sortBy" | "sortOrder">,
  ) => {
    const { config, whereClause, values, latestFollowUpJoin } = await buildWhereClause(filters);

    const result = await Database.query<{ total: number }>(
      `SELECT COUNT(c.id)::int AS total
       FROM ${config.tableName} c
       LEFT JOIN companies comp ON comp.id = c.company_id
       ${latestFollowUpJoin}
       ${getTaskAssignmentJoin(config, "c")}
       LEFT JOIN users created_user ON created_user.id = c.created_by
       LEFT JOIN users updated_user ON updated_user.id = c.updated_by
       ${whereClause}`,
      values,
    );

    return result.rows[0]?.total ?? 0;
  };

  const getSummary = async (
    filters: Omit<ContactFilters, "page" | "limit" | "sortBy" | "sortOrder"> = {},
  ): Promise<ContactSummary> => {
    const { contactType, config, whereClause, values } = await buildWhereClause(filters);
    const hasStoredStatus = await hasStoredStatusColumn(config);
    const latestFollowUpJoin = await getLatestFollowUpSummaryJoin(config, "c");

    const result = await Database.query<{
      total: number;
      next_follow_ups: number;
    }>(
      `SELECT
         COUNT(c.id)::int AS total,
         COUNT(c.id) FILTER (
           WHERE latest_follow_up.next_follow_up_date IS NOT NULL
         )::int AS next_follow_ups
       FROM ${config.tableName} c
       LEFT JOIN companies comp ON comp.id = c.company_id
       ${latestFollowUpJoin}
       ${getTaskAssignmentJoin(config, "c")}
       LEFT JOIN users created_user ON created_user.id = c.created_by
       LEFT JOIN users updated_user ON updated_user.id = c.updated_by
       ${whereClause}`,
      values,
    );

    return {
      total: result.rows[0]?.total ?? 0,
      contact_type: contactType,
      next_follow_ups: result.rows[0]?.next_follow_ups ?? 0,
    };
  };

  const listFollowUpToday = async (): Promise<Contact[]> => {
    return [];
  };

  const listFollowUpOverdue = async (): Promise<Contact[]> => {
    return [];
  };

  const assignMany = async (
    contactIds: string[],
    assignedTo: string,
    assignedBy: string,
  ) => {
    const transaction = await Database.beginTransaction();

    try {
      const result = await Database.query<{ id: string }>(
        `UPDATE contacts
         SET assigned_to = $1,
             assigned_by = $2,
             assigned_at = NOW(),
             updated_by = $2,
             updated_at = NOW()
         WHERE id = ANY($3::uuid[])
         RETURNING id`,
        [assignedTo, assignedBy, contactIds],
        transaction,
      );

      await Database.commitTransaction(transaction);

      await Promise.all(
        result.rows.map((row) =>
          cacheDel(getCacheKey("contact", "organization", row.id)),
        ),
      );
      await cacheDelByPattern("contacts:list:*");

      return {
        updated_count: result.rows.length,
        contact_ids: result.rows.map((row) => row.id),
      };
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const listAssignees = async (): Promise<ContactAssigneeSummary[]> => {
    const result = await Database.query<{
      user_id: string;
      full_name: string;
      email: string;
      role_name: string | null;
      assigned_contacts: number;
    }>(
      `WITH latest_task_assignments AS (
         SELECT DISTINCT ON (expanded.contact_id)
           expanded.contact_id,
           expanded.assigned_to
         FROM (
           SELECT
             unnest(COALESCE(t.contact_ids, ARRAY[]::uuid[])) AS contact_id,
             t.assigned_to,
             t.created_at,
             t.updated_at,
             t.id
           FROM tasks t
         ) expanded
         ORDER BY expanded.contact_id, expanded.created_at DESC NULLS LAST, expanded.updated_at DESC NULLS LAST, expanded.id DESC
       )
       SELECT
         u.id AS user_id,
         u.full_name,
         u.email,
         r.name AS role_name,
         COUNT(c.id)::int AS assigned_contacts
        FROM users u
        LEFT JOIN roles r ON r.id = u.role_id
        LEFT JOIN latest_task_assignments lta ON lta.assigned_to = u.id
        LEFT JOIN contacts c ON c.id = lta.contact_id
        WHERE u.is_active = true
          AND r.name = 'user'
        GROUP BY u.id, u.full_name, u.email, r.name
        HAVING COUNT(c.id) > 0
        ORDER BY assigned_contacts DESC, u.full_name ASC`,
    );

    return result.rows.map((row) => ({
      user_id: row.user_id,
      full_name: row.full_name,
      email: row.email,
      role_name: row.role_name,
      assigned_contacts: row.assigned_contacts,
    }));
  };

  return {
    create,
    findById,
    findByAnyEmail,
    findByAnyPhoneNumber,
    findAllByAnyEmailOrPhoneNumber,
    findDuplicateByIdentity,
    mergeDuplicateContact,
    update,
    syncStatus,
    delete: remove,
    findAll,
    getCount,
    getSummary,
    listFollowUpToday,
    listFollowUpOverdue,
    assignMany,
    listAssignees,
  };
};

export default makeContactModel;
