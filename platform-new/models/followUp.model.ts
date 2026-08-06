import type { CreateFollowUpInput, FollowUp, FollowUpContactType } from "../types/followUp.types";
import {
  normalizeFollowUpContactType,
  parseFollowUpContactType,
} from "../utils/contactType";

interface QueryResultRow {
  [key: string]: unknown;
}

interface DatabaseLike {
  query: <T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
    transaction?: any,
  ) => Promise<{ rows: T[]; rowCount?: number | null }>;
}

interface FollowUpModelDependencies {
  Database: DatabaseLike;
  uuidv7: () => string;
  cacheDel?: (key: string) => Promise<void>;
  cacheDelByPattern?: (pattern: string) => Promise<void>;
}

const FOLLOW_UP_SORT = "f.created_at DESC, f.follow_up_date DESC NULLS LAST, f.id DESC";

const getUserDisplayNameSelect = (alias: string, output: string) =>
  `COALESCE(
    NULLIF(BTRIM(${alias}.full_name), ''),
    NULLIF(BTRIM(CONCAT_WS(' ', ${alias}.first_name, ${alias}.last_name)), ''),
    ${alias}.email
  ) AS ${output}`;

const mapFollowUp = (row: QueryResultRow): FollowUp => row as any;

const makeFollowUpModel = ({
  Database,
  uuidv7,
  cacheDel,
  cacheDelByPattern,
}: FollowUpModelDependencies) => {
  let hasFilesColumnCache: boolean | null = null;

  type FollowUpDueVisibility = "self" | "team" | "all";

  const isUuidLike = (value: unknown) => {
    if (typeof value !== "string") return false;
    const normalized = value.trim();
    if (!normalized) return false;
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalized);
  };

  const hasFilesColumn = async () => {
    if (typeof hasFilesColumnCache === "boolean") {
      return hasFilesColumnCache;
    }

    const result = await Database.query<{ exists: boolean }>(
      `SELECT EXISTS (
         SELECT 1
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = 'follow_ups'
           AND column_name = 'files'
       ) AS exists`,
    );

    hasFilesColumnCache = Boolean(result.rows[0]?.exists);
    return hasFilesColumnCache;
  };

  const getReferenceExpression = () => "f.contact_id";

  const getBaseSelect = async () => {
    const supportsFiles = await hasFilesColumn();
    const referenceExpression = getReferenceExpression();

    return `
      SELECT
        f.id,
        f.contact_type,
        f.contact_id,
        NULL::text AS my_contact_id,
        NULL::uuid AS lead_id,
        ${referenceExpression} AS reference_contact_id,
        f.status,
        f.follow_up_date,
        f.next_follow_up_date,
        f.follow_up_type,
        f.closing_date,
        f.title,
        f.description,
        ${supportsFiles ? "COALESCE(f.files, ARRAY[]::text[])" : "ARRAY[]::text[]"} AS files,
        f.created_at,
        f.updated_at,
        f.created_by,
        ${getUserDisplayNameSelect("created_user", "created_by_name")},
        f.updated_by,
        ${getUserDisplayNameSelect("updated_user", "updated_by_name")}
      FROM follow_ups f
      LEFT JOIN users created_user ON created_user.id = f.created_by
      LEFT JOIN users updated_user ON updated_user.id = f.updated_by
    `;
  };

  const create = async (
    data: CreateFollowUpInput & {
      contact_type: FollowUpContactType;
      created_by: string;
      updated_by?: string | null;
    },
  ) => {
    const contactType = parseFollowUpContactType(data.contact_type);
    if (!contactType) {
      throw new Error("Follow up contact_type is required");
    }

    const id = uuidv7();
    const now = new Date();
    const supportsFiles = await hasFilesColumn();
    const columns = [
      "id",
      "contact_type",
      "contact_id",
      "status",
      "follow_up_date",
      "next_follow_up_date",
      "follow_up_type",
      "closing_date",
      "title",
      "description",
    ];
    const values: unknown[] = [
      id,
      contactType,
      String(data.contact_id),
      data.status ?? "new",
      data.follow_up_date ?? null,
      data.next_follow_up_date ?? null,
      data.follow_up_type ?? null,
      data.closing_date ?? null,
      data.title ?? null,
      data.description ?? null,
    ];

    if (supportsFiles) {
      columns.push("files");
      values.push(data.files ?? []);
    }

    columns.push("created_by", "updated_by", "created_at", "updated_at");
    values.push(data.created_by, data.updated_by ?? null, now, data.updated_by ? now : null);

    const result = await Database.query(
      `INSERT INTO follow_ups (${columns.join(", ")})
       VALUES (${columns.map((_, valueIndex) => `$${valueIndex + 1}`).join(",")})
       RETURNING id`,
      values,
    );

    if (cacheDelByPattern) {
      await Promise.all([
        cacheDelByPattern("contacts:list:*"),
        cacheDelByPattern("contact:*"),
        cacheDelByPattern("sales-import:*"),
      ]);
    } else if (cacheDel) {
      await cacheDel(`contact:${contactType}:${data.contact_id}`);
    }

    return findById(String(result.rows[0]?.id));
  };

  const findById = async (id: string): Promise<FollowUp | null> => {
    const result = await Database.query(
      `${await getBaseSelect()}
       WHERE f.id = $1`,
      [id],
    );

    if (!result.rows[0]) {
      return null;
    }

    return mapFollowUp(result.rows[0]);
  };

  const listByContact = async (
    contactId: string,
    contactType: FollowUpContactType,
    pagination: { page: number; limit: number },
  ) => {
    const normalizedContactType = parseFollowUpContactType(contactType);
    if (!normalizedContactType) {
      throw new Error("Follow up contact_type is required");
    }

    const limit = pagination.limit;
    const offset = (pagination.page - 1) * limit;

    const [countResult, dataResult] = await Promise.all([
      Database.query<{ total: number }>(
        `SELECT COUNT(*)::int AS total
         FROM follow_ups f
         WHERE f.contact_type = $1
           AND f.contact_id = $2`,
        [normalizedContactType, contactId],
      ),
      Database.query(
        `${await getBaseSelect()}
         WHERE f.contact_type = $1
           AND f.contact_id = $2
         ORDER BY ${FOLLOW_UP_SORT}
         LIMIT $3 OFFSET $4`,
        [normalizedContactType, contactId, limit, offset],
      ),
    ]);

    return {
      followUps: dataResult.rows.map(mapFollowUp),
      total: countResult.rows[0]?.total ?? 0,
    };
  };

  const findLatestByContact = async (
    contactId: string,
    contactType: FollowUpContactType,
  ): Promise<FollowUp | null> => {
    const normalizedContactType = parseFollowUpContactType(contactType);
    if (!normalizedContactType) {
      throw new Error("Follow up contact_type is required");
    }

    const result = await Database.query(
      `${await getBaseSelect()}
       WHERE f.contact_type = $1
         AND f.contact_id = $2
       ORDER BY ${FOLLOW_UP_SORT}
       LIMIT 1`,
      [normalizedContactType, contactId],
    );

    if (!result.rows[0]) {
      return null;
    }

    return mapFollowUp(result.rows[0]);
  };

  const listByUser = async (params: {
    user_id: string;
    search?: string;
    created_by?: string;
    status?: string;
    contact_type?: string;
    follow_up_type?: string;
    follow_up_date?: string;
    next_follow_up_date?: string;
    closing_date?: string;
    created_at?: string;
    updated_at?: string;
    page: number;
    limit: number;
    userRole?: string;
    userPermissions?: string[];
  }) => {
    const referenceExpression = getReferenceExpression();
    const directFileContactJoin = `
       LEFT JOIN file_contacts direct_fc
         ON f.contact_type = 'file_contact'
        AND direct_fc.id::text = f.contact_id
    `;
    const leadJoins = `
       LEFT JOIN leads l
         ON f.contact_type = 'lead'
        AND l.id::text = f.contact_id
       LEFT JOIN file_contacts fc
         ON COALESCE(l.contact_type, 'file_contact') = 'file_contact'
        AND fc.id::text = l.contact_id
       LEFT JOIN contacts lc
         ON l.contact_type = 'organization'
        AND lc.id::text = l.contact_id
       LEFT JOIN my_contacts lmc
         ON l.contact_type = 'my_contact'
        AND lmc.id::text = l.contact_id
    `;
    const contactNameExpression = "COALESCE(c.name, mc.name, direct_fc.name, fc.name, lc.name, lmc.name)";
    const followUpCreatorJoin = `LEFT JOIN users fu_creator ON fu_creator.id = f.created_by`;
    const offset = (params.page - 1) * params.limit;
    const queryParams: unknown[] = [params.user_id];
    let searchClause = "";
    let statusClause = "";
    let contactTypeClause = "";
    let createdByClause = "";

    if (params.search) {
      queryParams.push(`%${params.search}%`);
      searchClause = `AND (
          c.name ILIKE $${queryParams.length}
          OR mc.name ILIKE $${queryParams.length}
          OR direct_fc.name ILIKE $${queryParams.length}
          OR fc.name ILIKE $${queryParams.length}
          OR lc.name ILIKE $${queryParams.length}
          OR lmc.name ILIKE $${queryParams.length}
        )`;
    }

    if (params.status) {
      queryParams.push(params.status);
      statusClause = `AND f.status = $${queryParams.length}`;
    }

    if (params.contact_type) {
      queryParams.push(params.contact_type);
      contactTypeClause = `AND f.contact_type = $${queryParams.length}`;
    }

    if (params.created_by) {
      const createdBy = String(params.created_by).trim();
      queryParams.push(createdBy);
      createdByClause = isUuidLike(createdBy)
        ? `AND f.created_by = $${queryParams.length}::uuid`
        : `AND (
            COALESCE(fu_creator.full_name, '') ILIKE $${queryParams.length}
            OR COALESCE(fu_creator.email, '') ILIKE $${queryParams.length}
            OR f.created_by::text ILIKE $${queryParams.length}
          )`;
      if (!isUuidLike(createdBy)) {
        queryParams[queryParams.length - 1] = `%${createdBy}%`;
      }
    }

    let followUpTypeClause = "";
    if (params.follow_up_type) {
      queryParams.push(params.follow_up_type);
      followUpTypeClause = `AND f.follow_up_type = $${queryParams.length}`;
    }

    let dateClause = "";
    if (params.follow_up_date) {
      queryParams.push(params.follow_up_date);
      dateClause += ` AND f.follow_up_date::date = $${queryParams.length}::date`;
    }
    if (params.next_follow_up_date) {
      queryParams.push(params.next_follow_up_date);
      dateClause += ` AND f.next_follow_up_date::date = $${queryParams.length}::date`;
    }
    if (params.closing_date) {
      queryParams.push(params.closing_date);
      dateClause += ` AND f.closing_date::date = $${queryParams.length}::date`;
    }
    if (params.created_at) {
      queryParams.push(params.created_at);
      dateClause += ` AND f.created_at::date = $${queryParams.length}::date`;
    }
    if (params.updated_at) {
      queryParams.push(params.updated_at);
      dateClause += ` AND f.updated_at::date = $${queryParams.length}::date`;
    }

    const accessWhere = `(
      f.created_by = $1::uuid
      OR (
        f.contact_type = 'lead'
        AND (
          l.created_by = $1::uuid
          OR 'all' = ANY(COALESCE(l.accessibility, ARRAY[]::text[]))
          OR (
            'selected' = ANY(COALESCE(l.accessibility, ARRAY[]::text[]))
            AND $1::text = ANY(COALESCE(l.accessibility, ARRAY[]::text[]))
          )
          OR $1::uuid = ANY(COALESCE(l.assigned_users, ARRAY[]::uuid[]))
        )
      )
      OR (
        f.contact_type = 'my_contact'
        AND (
          mc.created_by = $1::uuid
          OR $1::uuid = ANY(COALESCE(mc.accessibility, ARRAY[]::uuid[]))
        )
      )
      OR (
        f.contact_type = 'organization'
        AND (
          c.created_by = $1::uuid
          OR c.assigned_to = $1::uuid
        )
      )
      OR (
        f.contact_type = 'file_contact'
        AND direct_fc.created_by = $1::uuid
      )
    )`;

    const isSuperUser = params.userRole === "super_admin" || params.userPermissions?.includes("*");
    const baseWhere = `WHERE ${isSuperUser ? "($1::uuid IS NOT NULL)" : accessWhere} ${searchClause} ${statusClause} ${contactTypeClause} ${createdByClause} ${followUpTypeClause} ${dateClause}`;

    const countResult = await Database.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM follow_ups f
       ${followUpCreatorJoin}
       LEFT JOIN contacts c
         ON f.contact_type = 'organization'
        AND c.id::text = f.contact_id
       LEFT JOIN my_contacts mc
         ON f.contact_type = 'my_contact'
        AND mc.id::text = f.contact_id
       ${directFileContactJoin}
       ${leadJoins}
       ${baseWhere}`,
      queryParams,
    );

    const limitParam = queryParams.length + 1;
    const offsetParam = queryParams.length + 2;

    const dataResult = await Database.query(
      `SELECT
          f.id,
          f.contact_type,
          ${referenceExpression} AS reference_contact_id,
          ${contactNameExpression} AS contact_name,
          f.contact_id,
          NULL::text AS my_contact_id,
          NULL::uuid AS lead_id,
          COALESCE(direct_fc.import_file_id::text, fc.import_file_id::text) AS import_file_id,
          f.status,
          f.follow_up_date,
          f.next_follow_up_date,
          f.follow_up_type,
          f.closing_date,
          f.title,
          f.description,
          ${await hasFilesColumn() ? "COALESCE(f.files, ARRAY[]::text[])" : "ARRAY[]::text[]"} AS files,
          f.created_at,
          f.updated_at,
          f.created_by,
          ${getUserDisplayNameSelect("created_user", "created_by_name")},
          f.updated_by,
          ${getUserDisplayNameSelect("updated_user", "updated_by_name")}
        FROM follow_ups f
        ${followUpCreatorJoin}
        LEFT JOIN contacts c
          ON f.contact_type = 'organization'
         AND c.id::text = f.contact_id
        LEFT JOIN my_contacts mc
          ON f.contact_type = 'my_contact'
         AND mc.id::text = f.contact_id
        ${directFileContactJoin}
        ${leadJoins}
        LEFT JOIN users created_user ON created_user.id = f.created_by
        LEFT JOIN users updated_user ON updated_user.id = f.updated_by
        ${baseWhere}
        ORDER BY ${FOLLOW_UP_SORT}
        LIMIT $${limitParam} OFFSET $${offsetParam}`,
      [...queryParams, params.limit, offset],
    );

    return {
      followUps: dataResult.rows.map(mapFollowUp),
      total: countResult.rows[0]?.total ?? 0,
    };
  };

  const listDueTodayByUser = async (params: {
    user_id: string;
    localDate: string;
    timeZone: string;
    status?: string;
    limit?: number;
  }) => {
    const referenceExpression = getReferenceExpression();
    const directFileContactJoin = `
        LEFT JOIN file_contacts file_contact
          ON f.contact_type = 'file_contact'
         AND file_contact.id::text = f.contact_id
      `;
    const leadJoins = `
        LEFT JOIN leads lead_contact
          ON f.contact_type = 'lead'
         AND lead_contact.id::text = f.contact_id
        LEFT JOIN file_contacts lead_file_contact
          ON COALESCE(lead_contact.contact_type, 'file_contact') = 'file_contact'
         AND lead_file_contact.id::text = lead_contact.contact_id
        LEFT JOIN contacts lead_org_contact
          ON lead_contact.contact_type = 'organization'
         AND lead_org_contact.id::text = lead_contact.contact_id
        LEFT JOIN my_contacts lead_my_contact
          ON lead_contact.contact_type = 'my_contact'
         AND lead_my_contact.id::text = lead_contact.contact_id
      `;
    const contactNameExpression = "COALESCE(org_contact.name, my_contact.name, file_contact.name, lead_file_contact.name, lead_org_contact.name, lead_my_contact.name)";
    const status = String(params.status ?? "follow_up");
    const limit = Math.max(1, Math.min(5000, Number(params.limit ?? 200)));

    const result = await Database.query(
      `
        SELECT
          f.contact_type,
          ${referenceExpression} AS reference_contact_id,
          ${contactNameExpression} AS contact_name,
          f.status,
          f.next_follow_up_date
        FROM follow_ups f
        LEFT JOIN contacts org_contact
          ON f.contact_type = 'organization'
         AND org_contact.id::text = f.contact_id
        LEFT JOIN my_contacts my_contact
          ON f.contact_type = 'my_contact'
         AND my_contact.id::text = f.contact_id
        ${directFileContactJoin}
        ${leadJoins}
        WHERE f.created_by = $1::uuid
          AND f.status = $2
          AND f.next_follow_up_date IS NOT NULL
          AND (f.next_follow_up_date AT TIME ZONE $3)::date = $4::date
        ORDER BY f.next_follow_up_date ASC NULLS LAST, f.created_at ASC, f.id ASC
        LIMIT $5
      `,
      [params.user_id, status, params.timeZone, params.localDate, limit],
    );

    return result.rows.map((row: any) => ({
      contact_type: normalizeFollowUpContactType(row.contact_type),
      reference_contact_id: String(row.reference_contact_id ?? ""),
      contact_name: String(row.contact_name ?? ""),
      status: String(row.status ?? ""),
      next_follow_up_date: row.next_follow_up_date ?? null,
    }));
  };

  const getDueStatsByUser = async (params: {
    user_id: string;
    localDate: string; // YYYY-MM-DD (local date in `timeZone`)
    timeZone: string;
    visibility?: FollowUpDueVisibility; // self (default), team, all
    limitUpcoming?: number; // default 20
  }): Promise<{
    dueToday: {
      total: number;
      follow_ups: { id: string; title: string | null; description: string | null; next_follow_up_date: string | null }[];
    };
    overdue: {
      total: number;
      follow_ups: { id: string; title: string | null; description: string | null; next_follow_up_date: string | null }[];
    };
    upcoming: {
      total: number;
      follow_ups: { id: string; title: string | null; description: string | null; next_follow_up_date: string | null }[];
    };
  }> => {
    const visibility: FollowUpDueVisibility = params.visibility ?? "self";
    const upcomingLimit = Math.max(1, Math.min(200, Number(params.limitUpcoming ?? 20)));

    const visibilityCte =
      visibility === "team"
        ? `WITH RECURSIVE team AS (
             SELECT u.id
             FROM users u
             WHERE u.id = $3::uuid
             UNION ALL
             SELECT child.id
             FROM users child
             INNER JOIN team t ON child.manager_id = t.id
           )`
        : "";

    const runBucket = async (
      operator: "=" | "<" | ">",
      orderBy: string,
      limit: number,
    ) => {
      const baseWhere = `
        WHERE f.next_follow_up_date IS NOT NULL
          AND (f.next_follow_up_date AT TIME ZONE $1)::date ${operator} $2::date
      `;

      const { query, values } =
        visibility === "all"
          ? {
              query: `
                SELECT
                  f.id::text AS follow_up_id,
                  f.title AS title,
                  f.description AS description,
                  f.next_follow_up_date AS next_follow_up_date,
                  COUNT(*) OVER()::int AS total_count
                FROM follow_ups f
                ${baseWhere}
                ORDER BY ${orderBy}
                LIMIT $3
              `,
              values: [params.timeZone, params.localDate, limit] as unknown[],
            }
          : visibility === "team"
            ? {
                query: `
                  ${visibilityCte}
                  SELECT
                    f.id::text AS follow_up_id,
                    f.title AS title,
                    f.description AS description,
                    f.next_follow_up_date AS next_follow_up_date,
                    COUNT(*) OVER()::int AS total_count
                  FROM follow_ups f
                  ${baseWhere}
                    AND f.created_by IN (SELECT id FROM team)
                  ORDER BY ${orderBy}
                  LIMIT $4
                `,
                values: [params.timeZone, params.localDate, params.user_id, limit] as unknown[],
              }
            : {
                query: `
                  SELECT
                    f.id::text AS follow_up_id,
                    f.title AS title,
                    f.description AS description,
                    f.next_follow_up_date AS next_follow_up_date,
                    COUNT(*) OVER()::int AS total_count
                  FROM follow_ups f
                  ${baseWhere}
                    AND f.created_by = $3::uuid
                  ORDER BY ${orderBy}
                  LIMIT $4
                `,
                values: [params.timeZone, params.localDate, params.user_id, limit] as unknown[],
              };

      const result = await Database.query<{
        follow_up_id: string;
        title: string | null;
        description: string | null;
        next_follow_up_date: string | Date | null;
        total_count: number;
      }>(
        query,
        values,
      );

      const total = Number(result.rows[0]?.total_count ?? 0);
      const follow_ups = result.rows
        .map((row) => ({
          id: String(row.follow_up_id ?? ""),
          title: row.title ?? null,
          description: row.description ?? null,
          next_follow_up_date: row.next_follow_up_date
            ? new Date(row.next_follow_up_date).toISOString()
            : null,
        }))
        .filter((item) => Boolean(item.id));

      return { total, follow_ups };
    };

    const [dueToday, overdue, upcoming] = await Promise.all([
      runBucket("=", "f.next_follow_up_date ASC NULLS LAST, f.created_at ASC, f.id ASC", 200),
      runBucket("<", "f.next_follow_up_date DESC NULLS LAST, f.created_at ASC, f.id ASC", 200),
      runBucket(">", "f.next_follow_up_date ASC NULLS LAST, f.created_at ASC, f.id ASC", upcomingLimit),
    ]);

    return { dueToday, overdue, upcoming };
  };

  const getRecentByUser = async (params: {
    user_id: string;
    localDate: string; // YYYY-MM-DD (local date in `timeZone`)
    timeZone: string;
    visibility?: FollowUpDueVisibility; // self (default), team, all
    limit?: number;
  }): Promise<{
    total: number;
    localDate: string;
    timeZone: string;
    follow_ups: {
      id: string;
      contact_id: string | null;
      title: string | null;
      description: string | null;
      status: string | null;
      follow_up_type: string | null;
      follow_up_date: string | null;
      next_follow_up_date: string | null;
      contact_type: string | null;
      contact_name: string | null;
      company_name: string | null;
      import_file_id: string | null;
      created_at: string | null;
      created_by: string | null;
      created_by_name: string | null;
    }[];
  }> => {
    const visibility: FollowUpDueVisibility = params.visibility ?? "self";
    const limit = Math.max(1, Math.min(100, Number(params.limit ?? 20)));

    const visibilityCte =
      visibility === "team"
        ? `WITH RECURSIVE team AS (
             SELECT u.id
             FROM users u
             WHERE u.id = $3::uuid
             UNION ALL
             SELECT child.id
             FROM users child
             INNER JOIN team t ON child.manager_id = t.id
           )`
        : "";

    const joins = `
      LEFT JOIN contacts org_contact
        ON f.contact_type = 'organization'
       AND org_contact.id::text = f.contact_id
      LEFT JOIN companies org_company
        ON org_company.id = org_contact.company_id
      LEFT JOIN my_contacts my_contact
        ON f.contact_type = 'my_contact'
       AND my_contact.id::text = f.contact_id
       AND my_contact.deleted_at IS NULL
      LEFT JOIN companies my_company
        ON my_company.id = my_contact.company_id
      LEFT JOIN file_contacts file_contact
        ON f.contact_type = 'file_contact'
       AND file_contact.id::text = f.contact_id
       AND file_contact.deleted_at IS NULL
      LEFT JOIN companies file_company
        ON file_company.id = file_contact.company_id
      LEFT JOIN leads lead_contact
        ON f.contact_type = 'lead'
       AND lead_contact.id::text = f.contact_id
      LEFT JOIN file_contacts lead_file_contact
        ON COALESCE(lead_contact.contact_type, 'file_contact') = 'file_contact'
       AND lead_file_contact.id::text = lead_contact.contact_id
       AND lead_file_contact.deleted_at IS NULL
      LEFT JOIN companies lead_file_company
        ON lead_file_company.id = lead_file_contact.company_id
      LEFT JOIN contacts lead_org_contact
        ON lead_contact.contact_type = 'organization'
       AND lead_org_contact.id::text = lead_contact.contact_id
      LEFT JOIN companies lead_org_company
        ON lead_org_company.id = lead_org_contact.company_id
      LEFT JOIN my_contacts lead_my_contact
        ON lead_contact.contact_type = 'my_contact'
       AND lead_my_contact.id::text = lead_contact.contact_id
       AND lead_my_contact.deleted_at IS NULL
      LEFT JOIN companies lead_my_company
        ON lead_my_company.id = lead_my_contact.company_id
      LEFT JOIN users created_user
        ON created_user.id = f.created_by
    `;
    const contactNameExpression = "COALESCE(org_contact.name, my_contact.name, file_contact.name, lead_file_contact.name, lead_org_contact.name, lead_my_contact.name)";
    const companyNameExpression = "COALESCE(org_company.name, my_company.name, file_company.name, lead_file_company.name, lead_org_company.name, lead_my_company.name)";
    const baseWhere = `
      WHERE f.created_at IS NOT NULL
        AND (f.created_at AT TIME ZONE $1)::date >= ($2::date - 6)
        AND (f.created_at AT TIME ZONE $1)::date <= $2::date
    `;
    const selectClause = `
      SELECT
        f.id::text AS follow_up_id,
        f.contact_id::text AS contact_id,
        f.title AS title,
        f.description AS description,
        f.status AS status,
        f.follow_up_type AS follow_up_type,
        f.follow_up_date AS follow_up_date,
        f.next_follow_up_date AS next_follow_up_date,
        f.contact_type AS contact_type,
        ${contactNameExpression} AS contact_name,
        ${companyNameExpression} AS company_name,
        file_contact.import_file_id::text AS import_file_id,
        f.created_at AS created_at,
        f.created_by::text AS created_by,
        COALESCE(
          NULLIF(BTRIM(created_user.full_name), ''),
          NULLIF(BTRIM(CONCAT_WS(' ', created_user.first_name, created_user.last_name)), ''),
          created_user.email
        ) AS created_by_name,
        COUNT(*) OVER()::int AS total_count
      FROM follow_ups f
      ${joins}
    `;

    const { query, values } =
      visibility === "all"
        ? {
            query: `
              ${selectClause}
              ${baseWhere}
              ORDER BY f.created_at DESC NULLS LAST, f.id DESC
              LIMIT $3
            `,
            values: [params.timeZone, params.localDate, limit] as unknown[],
          }
        : visibility === "team"
          ? {
              query: `
                ${visibilityCte}
                ${selectClause}
                ${baseWhere}
                  AND f.created_by IN (SELECT id FROM team)
                ORDER BY f.created_at DESC NULLS LAST, f.id DESC
                LIMIT $4
              `,
              values: [params.timeZone, params.localDate, params.user_id, limit] as unknown[],
            }
          : {
              query: `
                ${selectClause}
                ${baseWhere}
                  AND f.created_by = $3::uuid
                ORDER BY f.created_at DESC NULLS LAST, f.id DESC
                LIMIT $4
              `,
              values: [params.timeZone, params.localDate, params.user_id, limit] as unknown[],
            };

    const result = await Database.query<{
      follow_up_id: string;
      contact_id: string | null;
      title: string | null;
      description: string | null;
      status: string | null;
      follow_up_type: string | null;
      follow_up_date: string | Date | null;
      next_follow_up_date: string | Date | null;
      contact_type: string | null;
      contact_name: string | null;
      company_name: string | null;
      import_file_id: string | null;
      created_at: string | Date | null;
      created_by: string | null;
      created_by_name: string | null;
      total_count: number;
    }>(query, values);

    const total = Number(result.rows[0]?.total_count ?? 0);
    const follow_ups = result.rows
      .map((row) => ({
        id: String(row.follow_up_id ?? ""),
        contact_id: row.contact_id ?? null,
        title: row.title ?? null,
        description: row.description ?? null,
        status: row.status ?? null,
        follow_up_type: row.follow_up_type ?? null,
        follow_up_date: row.follow_up_date
          ? new Date(row.follow_up_date).toISOString()
          : null,
        next_follow_up_date: row.next_follow_up_date
          ? new Date(row.next_follow_up_date).toISOString()
          : null,
        contact_type: row.contact_type ?? null,
        contact_name: row.contact_name ?? null,
        company_name: row.company_name ?? null,
        import_file_id: row.import_file_id ?? null,
        created_at: row.created_at ? new Date(row.created_at).toISOString() : null,
        created_by: row.created_by ?? null,
        created_by_name: row.created_by_name ?? null,
      }))
      .filter((item) => Boolean(item.id));

    return {
      total,
      localDate: params.localDate,
      timeZone: params.timeZone,
      follow_ups,
    };
  };

  const findDueSoonReminders = async (now: Date, cutoff: Date) => {
    const referenceExpression = getReferenceExpression();
    const result = await Database.query(
      `SELECT
          f.id,
          f.contact_type,
          ${referenceExpression} AS reference_contact_id,
          COALESCE(c.name, mc.name, fc.name) AS contact_name,
          f.status,
          f.next_follow_up_date,
          f.closing_date,
          f.title,
          f.created_by
        FROM follow_ups f
        LEFT JOIN contacts c
          ON f.contact_type = 'organization'
         AND c.id::text = f.contact_id
        LEFT JOIN my_contacts mc
          ON f.contact_type = 'my_contact'
         AND mc.id::text = f.contact_id
        LEFT JOIN file_contacts fc
          ON f.contact_type = 'file_contact'
         AND fc.id::text = f.contact_id
        WHERE f.status NOT IN ('converted', 'cancelled')
          AND (
            (f.next_follow_up_date > $1 AND f.next_follow_up_date <= $2)
            OR
            (f.closing_date > $1 AND f.closing_date <= $2)
          )`,
      [now, cutoff],
    );
    return result.rows;
  };

  return {
    create,
    findById,
    listByContact,
    listDueTodayByUser,
    findDueSoonReminders,
    findLatestByContact,
    listByUser,
    getDueStatsByUser,
    getRecentByUser,
  };
};

export default makeFollowUpModel;
