import type {
  Company as CompanyRow,
  CompanyContactListItem,
  CompanyCrudCreateInput,
  CompanyCrudModelDependencies,
  CompanyCrudRow,
  CompanyCrudUpdateInput,
  CompanyModelDependencies,
  CompanyProjectSummaryRow,
  CreateCompanyPayload,
} from "../types/company.types";



// Allowed columns for sorting in findAll
const ALLOWED_SORT_COLUMNS = new Set(["name", "city", "state", "created_at", "updated_at"]);
const CACHE_TTL = 150;
const COMPANY_SOFT_DELETE_COLUMNS_CACHE_KEY = "companies:schema:has_soft_delete_columns";
const COMPANY_LIST_CACHE_VERSION = "v2";


const COMPANY_COLUMNS = `
  id,
  name,
  website,
  address_line_1,
  address_line_2,
  city,
  state,
  pin_code,
  emails,
  phones,
  created_by,
  created_at,
  updated_at
`;

const COMPANY_COLUMNS_WITH_ALIAS = `
  c.id,
  c.name,
  c.website,
  c.address_line_1,
  c.address_line_2,
  c.city,
  c.state,
  c.pin_code,
  c.emails,
  c.phones,
  c.created_by,
  c.created_at,
  c.updated_at
`;

// Helper to map a database row to a company object
const mapRow = (row: any): CompanyRow => row as any;

const makeCompanyModel = ({
  Database,
  uuidv7,
  cacheGet,
  cacheSet,
  cacheDel,
  cacheDelByPattern,
}: CompanyModelDependencies) => {
  const invalidateLinkedContactCaches = async (companyId?: string) => {
    if (!companyId) {
      return;
    }

    const contactResult = await Database.query<{ id: string }>(
      `SELECT id
       FROM contacts
       WHERE company_id = $1`,
      [companyId],
    );

    await Promise.all(
      contactResult.rows.map((row) => cacheDel?.(`contact:${row.id}`)),
    );
    await cacheDelByPattern?.("contacts:list:*");
  };

  const hasSoftDeleteColumns = async (): Promise<boolean> => {
    const cached = await cacheGet?.(COMPANY_SOFT_DELETE_COLUMNS_CACHE_KEY);
    if (typeof cached === "boolean") {
      return cached;
    }

    const result = await Database.query<{ has_deleted_at: boolean; has_deleted_by: boolean }>(
      `SELECT
         EXISTS (
           SELECT 1
           FROM information_schema.columns
           WHERE table_name = 'companies'
             AND column_name = 'deleted_at'
         ) AS has_deleted_at,
         EXISTS (
           SELECT 1
           FROM information_schema.columns
           WHERE table_name = 'companies'
             AND column_name = 'deleted_by'
         ) AS has_deleted_by`
    );

    const exists =
      Boolean(result.rows[0]?.has_deleted_at) && Boolean(result.rows[0]?.has_deleted_by);

    await cacheSet?.(COMPANY_SOFT_DELETE_COLUMNS_CACHE_KEY, exists, CACHE_TTL);
    return exists;
  };

  const invalidateCompanyCaches = async (id?: string, name?: string) => {
    if (id) {
      await cacheDel?.(`company:${id}`);
    }
    if (name) {
      await cacheDel?.(`company:name:${name.toLowerCase()}`);
    }
    await cacheDelByPattern?.("companies:list:*");
    await invalidateLinkedContactCaches(id);
  };

  // ---------- findById (with optional caching) ----------
  const findById = async (
    id: string,
    transaction?: any
  ): Promise<CompanyRow | null> => {
    if (cacheGet && cacheSet) {
      const cacheKey = `company:${id}`;
      const cached = await cacheGet(cacheKey);
      if (cached) return cached;
    }

    const softDeleteCondition = (await hasSoftDeleteColumns())
      ? "AND c.deleted_at IS NULL"
      : "";

    const result = await Database.query<CompanyRow>(
      `SELECT
         ${COMPANY_COLUMNS_WITH_ALIAS},
         c.logo,
         c.updated_by,
         created_user.email AS created_by_email,
         created_user.full_name AS created_by_name,
         updated_user.email AS updated_by_email,
         updated_user.full_name AS updated_by_name,
         COALESCE(project_stats.projects_count, 0)::int AS projects_count
       FROM companies c
       LEFT JOIN users created_user ON created_user.id = c.created_by
       LEFT JOIN users updated_user ON updated_user.id = c.updated_by
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS projects_count
         FROM projects p
         WHERE p.company_id = c.id
           AND p.is_active = true
       ) project_stats ON true
       WHERE c.id = $1
         ${softDeleteCondition}`,
      [id],
      transaction
    );

    if (!result.rows[0]) return null;
    const company = mapRow(result.rows[0]);

    if (cacheGet && cacheSet) {
      await cacheSet(`company:${id}`, company, CACHE_TTL);
    }
    return company;
  };

  // ---------- findByName (optional caching) ----------
  const findByName = async (
    name: string,
    transaction?: any
  ): Promise<Pick<CompanyRow, 'id' | 'name'> | null> => {
    if (cacheGet && cacheSet) {
      const cacheKey = `company:name:${name.toLowerCase()}`;
      const cached = await cacheGet(cacheKey);
      if (cached) return cached;
    }

    const result = await Database.query<Pick<CompanyRow, 'id' | 'name'>>(
      `SELECT id, name
       FROM companies
       WHERE LOWER(name) = LOWER($1)
         ${await hasSoftDeleteColumns() ? "AND deleted_at IS NULL" : ""}
       LIMIT 1`,
      [name],
      transaction
    );

    const company = result.rows[0] ?? null;

    if (cacheGet && cacheSet && company) {
      await cacheSet(`company:name:${name.toLowerCase()}`, company, CACHE_TTL);
    }
    return company;
  };

  const findByAnyEmail = async (
    emails: string[],
    transaction?: any,
  ): Promise<Pick<CompanyRow, 'id' | 'name'> | null> => {
    if (!emails.length) return null;

    const normalized = emails.map((email) => email.trim().toLowerCase()).filter(Boolean);
    if (!normalized.length) return null;

    const result = await Database.query<Pick<CompanyRow, 'id' | 'name'>>(
      `SELECT id, name
       FROM companies
       WHERE EXISTS (
         SELECT 1
         FROM unnest(COALESCE(emails, ARRAY[]::text[])) AS existing_email
         WHERE LOWER(BTRIM(existing_email)) = ANY($1::text[])
       )
       ${await hasSoftDeleteColumns() ? "AND deleted_at IS NULL" : ""}
       LIMIT 1`,
      [normalized],
      transaction,
    );

    return result.rows[0] ?? null;
  };

  const findByAnyPhone = async (
    phoneNumbers: string[],
    transaction?: any,
  ): Promise<Pick<CompanyRow, 'id' | 'name'> | null> => {
    if (!phoneNumbers.length) return null;

    const normalized = phoneNumbers.map((phone) => phone.trim()).filter(Boolean);
    if (!normalized.length) return null;

    const result = await Database.query<Pick<CompanyRow, 'id' | 'name'>>(
      `SELECT id, name
       FROM companies
       WHERE EXISTS (
         SELECT 1
         FROM unnest(COALESCE(phones, ARRAY[]::text[])) AS existing_phone
         WHERE BTRIM(existing_phone) = ANY($1::text[])
       )
       ${await hasSoftDeleteColumns() ? "AND deleted_at IS NULL" : ""}
       LIMIT 1`,
      [normalized],
      transaction,
    );

    return result.rows[0] ?? null;
  };

  // ---------- create (supports full payload, optional transaction) ----------
  const create = async (
    payload: CreateCompanyPayload,
    transaction?: any
  ): Promise<CompanyRow | null> => {
    const id = uuidv7();
    const now = new Date();

    const result = await Database.query<CompanyRow>(
      `INSERT INTO companies (
        id, name, website,
        logo, address_line_1, address_line_2, city, state, pin_code,
        emails, phones, created_by, created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13)
      RETURNING ${COMPANY_COLUMNS}, logo`,
      [
        id,
        payload.name,
        payload.website ?? null,
        payload.logo ?? null,
        payload.address?.address_line_1 ?? null,
        payload.address?.address_line_2 ?? null,
        payload.address?.city ?? null,
        payload.address?.state ?? null,
        payload.address?.pin_code ?? null,
        payload.emails ?? [],
        payload.phones ?? [],
        payload.created_by ?? null,
        now,
      ],
      transaction
    );

    if (!result.rows[0]) return null;

    // Invalidate cache for this company if it exists (though it's new, no old cache)
    await invalidateCompanyCaches(id, payload.name);

    return mapRow(result.rows[0]);
  };

  // ---------- findOrCreate ----------
  const findOrCreate = async (
    payload: CreateCompanyPayload,
    transaction?: any
  ): Promise<CompanyRow | null> => {
    const existing = await findByName(payload.name, transaction);
    if (existing) {
      // If we only have id and name, fetch full data
      if (cacheGet && cacheSet) {
        const full = await findById(existing.id, transaction);
        if (full) return full;
      }
      // Fallback: return the existing with minimal data (caller might need more)
      return existing as CompanyRow; // careful: existing only has id & name
    }
    return create(payload, transaction);
  };

  // ---------- update (partial update, optional transaction) ----------
  const update = async (
    id: string,
    data: CompanyCrudUpdateInput & { updated_at?: Date },
    transaction?: any
  ): Promise<CompanyRow | null> => {
    const setClauses: string[] = [];
    const values: any[] = [];
    let i = 1;

    // Map fields to update
    if (data.name !== undefined) {
      setClauses.push(`name = $${i++}`);
      values.push(data.name);
    }
    if (data.website !== undefined) {
      setClauses.push(`website = $${i++}`);
      values.push(data.website);
    }
    if (data.logo !== undefined) {
      setClauses.push(`logo = $${i++}`);
      values.push(data.logo);
    }
    if (data.address?.address_line_1 !== undefined) {
      setClauses.push(`address_line_1 = $${i++}`);
      values.push(data.address.address_line_1);
    }
    if (data.address?.address_line_2 !== undefined) {
      setClauses.push(`address_line_2 = $${i++}`);
      values.push(data.address.address_line_2);
    }
    if (data.address?.city !== undefined) {
      setClauses.push(`city = $${i++}`);
      values.push(data.address.city);
    }
    if (data.address?.state !== undefined) {
      setClauses.push(`state = $${i++}`);
      values.push(data.address.state);
    }
    if (data.address?.pin_code !== undefined) {
      setClauses.push(`pin_code = $${i++}`);
      values.push(data.address.pin_code);
    }
    if (data.emails !== undefined) {
      setClauses.push(`emails = $${i++}`);
      values.push(data.emails);
    }
    if (data.phones !== undefined) {
      setClauses.push(`phones = $${i++}`);
      values.push(data.phones);
    }
    if (data.updated_by !== undefined) {
      setClauses.push(`updated_by = $${i++}`);
      values.push(data.updated_by);
    }

    // Always update updated_at
    const now = new Date();
    setClauses.push(`updated_at = $${i++}`);
    values.push(now);

    if (setClauses.length === 0) {
      // Nothing to update
      return findById(id, transaction);
    }

    values.push(id); // last value is the id for WHERE clause
    const result = await Database.query<CompanyRow>(
      `UPDATE companies
       SET ${setClauses.join(', ')}
       WHERE id = $${i}
       RETURNING ${COMPANY_COLUMNS}, logo, updated_by`,
      values,
      transaction
    );

    if (!result.rows[0]) return null;

    // Invalidate cache
    await invalidateCompanyCaches(id, data.name);

    return mapRow(result.rows[0]);
  };

  // ---------- findAll (with filters, pagination, sorting) ----------
  const findAll = async (
    filters: {
      search?: string;
      company_name?: string;
      address?: string;
      project_id?: string;
      has_projects?: boolean;
      city?: string;
      state?: string;
      created_by?: string;
      updated_by?: string;
      start_date?: Date;
      end_date?: Date;
      updated_start_date?: Date;
      updated_end_date?: Date;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
      page?: number;
      limit?: number;
    } = {},
    transaction?: any
  ) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (filters.search) {
      conditions.push(`c.name ILIKE $${i}`);
      values.push(`%${filters.search}%`);
      i++;
    }

    if (filters.company_name) {
      conditions.push(`c.name ILIKE $${i}`);
      values.push(`%${filters.company_name}%`);
      i++;
    }

    if (filters.address) {
      conditions.push(`(
        c.address_line_1 ILIKE $${i}
        OR c.address_line_2 ILIKE $${i}
        OR c.city ILIKE $${i}
        OR c.state ILIKE $${i}
        OR c.pin_code ILIKE $${i}
      )`);
      values.push(`%${filters.address}%`);
      i++;
    }

    if (filters.project_id) {
      conditions.push(`EXISTS (
        SELECT 1
        FROM projects project_filter
        WHERE project_filter.company_id = c.id
          AND project_filter.id = $${i}
          AND project_filter.is_active = true
      )`);
      values.push(filters.project_id);
      i++;
    }

    if (filters.has_projects === true) {
      conditions.push(`EXISTS (
        SELECT 1
        FROM projects project_exists
        WHERE project_exists.company_id = c.id
          AND project_exists.is_active = true
      )`);
    }

    if (filters.has_projects === false) {
      conditions.push(`NOT EXISTS (
        SELECT 1
        FROM projects project_exists
        WHERE project_exists.company_id = c.id
          AND project_exists.is_active = true
      )`);
    }

    if (filters.city) {
      conditions.push(`c.city = $${i}`);
      values.push(filters.city);
      i++;
    }

    if (filters.state) {
      conditions.push(`c.state = $${i}`);
      values.push(filters.state);
      i++;
    }

    if (filters.created_by) {
      conditions.push(`c.created_by = $${i}`);
      values.push(filters.created_by);
      i++;
    }

    if (filters.updated_by) {
      conditions.push(`c.updated_by = $${i}`);
      values.push(filters.updated_by);
      i++;
    }

    if (filters.start_date) {
      conditions.push(`c.created_at >= $${i}`);
      values.push(filters.start_date);
      i++;
    }

    if (filters.end_date) {
      conditions.push(`c.created_at <= $${i}`);
      values.push(filters.end_date);
      i++;
    }

    if (filters.updated_start_date) {
      conditions.push(`c.updated_at >= $${i}`);
      values.push(filters.updated_start_date);
      i++;
    }

    if (filters.updated_end_date) {
      conditions.push(`c.updated_at <= $${i}`);
      values.push(filters.updated_end_date);
      i++;
    }

    if (await hasSoftDeleteColumns()) {
      conditions.push("c.deleted_at IS NULL");
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sortBy = ALLOWED_SORT_COLUMNS.has(filters.sortBy ?? '') ? filters.sortBy : 'created_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const limit = filters.limit ?? 10;
    const offset = ((filters.page ?? 1) - 1) * limit;
    const cacheKey = `companies:list:${COMPANY_LIST_CACHE_VERSION}:${JSON.stringify({ ...filters, page: filters.page ?? 1, limit })}`;
    const cached = await cacheGet?.(cacheKey);
    if (cached) {
      return cached as { companies: CompanyRow[]; total: number };
    }

    const [countResult, dataResult] = await Promise.all([
      Database.query<{ total: number }>(
        `SELECT COUNT(DISTINCT c.id)::int AS total
         FROM companies c
         ${where}`,
        values,
        transaction
      ),
      Database.query<CompanyRow>(
        `SELECT
           ${COMPANY_COLUMNS_WITH_ALIAS},
           c.logo,
           c.updated_by,
           created_user.email AS created_by_email,
           created_user.full_name AS created_by_name,
           updated_user.email AS updated_by_email,
           updated_user.full_name AS updated_by_name,
           COALESCE(project_stats.projects_count, 0)::int AS projects_count,
           COALESCE(project_stats.projects, '[]'::json) AS projects
         FROM companies c
         LEFT JOIN users created_user ON created_user.id = c.created_by
         LEFT JOIN users updated_user ON updated_user.id = c.updated_by
         LEFT JOIN LATERAL (
           SELECT
             COUNT(*)::int AS projects_count,
             COALESCE(
               JSON_AGG(
                 JSONB_BUILD_OBJECT(
                   'project_id', p.id,
                   'project_name', p.name,
                   'project_description', p.description,
                   'project_stage', s.name
                 )
                 ORDER BY p.created_at DESC, p.id DESC
               ),
               '[]'::json
             ) AS projects
           FROM projects p
           LEFT JOIN stages s ON s.id = p.stage_id AND s.is_active = true
           WHERE p.company_id = c.id
             AND p.is_active = true
         ) project_stats ON true
         ${where}
         ORDER BY c.${sortBy} ${sortOrder}
         LIMIT $${i} OFFSET $${i + 1}`,
        [...values, limit, offset],
        transaction
      ),
    ]);

    const result = {
      companies: dataResult.rows.map(mapRow),
      total: countResult.rows[0]?.total ?? 0,
    };

    await cacheSet?.(cacheKey, result, CACHE_TTL);
    return result;
  };

  const getCount = async (
    filters: Omit<
      {
        search?: string;
        project_id?: string;
        has_projects?: boolean;
        city?: string;
        state?: string;
        created_by?: string;
        start_date?: Date;
        end_date?: Date;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
        page?: number;
        limit?: number;
      },
      "page" | "limit" | "sortBy" | "sortOrder"
    >,
  ) => {
    const { total } = await findAll({ ...filters, page: 1, limit: 1 });
    return total;
  };

  const getSummary = async () => {
    const whereClause = (await hasSoftDeleteColumns()) ? "WHERE c.deleted_at IS NULL" : "";

    const result = await Database.query<{
      total: number;
      with_projects: number;
      without_projects: number;
    }>(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (
           WHERE EXISTS (
             SELECT 1
             FROM projects p
             WHERE p.company_id = c.id
               AND p.is_active = true
           )
         )::int AS with_projects,
         COUNT(*) FILTER (
           WHERE NOT EXISTS (
             SELECT 1
             FROM projects p
             WHERE p.company_id = c.id
               AND p.is_active = true
           )
         )::int AS without_projects
       FROM companies c
       ${whereClause}`,
    );

    const summary = result.rows[0] ?? {
      total: 0,
      with_projects: 0,
      without_projects: 0,
    };

    return {
      total: summary.total ?? 0,
      with_projects: summary.with_projects ?? 0,
      without_projects: summary.without_projects ?? 0,
    };
  };

  const softDelete = async (id: string, userId: string) => {
    if (!(await hasSoftDeleteColumns())) {
      throw new Error("Soft delete columns are not available for companies");
    }

    const result = await Database.query(
      `UPDATE companies
       SET deleted_at = NOW(),
           deleted_by = $2,
           updated_at = NOW(),
           updated_by = $2
       WHERE id = $1
         AND deleted_at IS NULL
       RETURNING id, name`,
      [id, userId],
    );

    if (!result.rows[0]) {
      return false;
    }

    await invalidateCompanyCaches(id, String(result.rows[0].name ?? ""));
    return true;
  };

  const findVisibleContactsByCompanyId = async (
    companyId: string,
    currentUser?: { id?: string | null },
  ) => {
    const organizationContactsResult = await Database.query<CompanyContactListItem>(
      `SELECT
         ct.id,
         ct.name,
         ct.designation,
         COALESCE(ct.emails, ARRAY[]::text[]) AS emails,
         COALESCE(ct.phone_numbers, ARRAY[]::text[]) AS phone_numbers,
         ct.created_at,
         latest_follow_up.status AS current_status
       FROM contacts ct
       LEFT JOIN LATERAL (
         SELECT f.status
         FROM follow_ups f
         WHERE f.contact_type = 'organization'
           AND f.contact_id::text = ct.id::text
         ORDER BY f.created_at DESC, f.follow_up_date DESC NULLS LAST, f.id DESC
         LIMIT 1
       ) latest_follow_up ON TRUE
       WHERE ct.company_id = $1::uuid
       ORDER BY ct.created_at DESC`,
      [companyId],
    );

    const myContactsResult = await Database.query<CompanyContactListItem>(
      `SELECT
         mc.id,
         mc.name,
         mc.designation,
         COALESCE(mc.email, ARRAY[]::text[]) AS emails,
         COALESCE(mc.phone_no, ARRAY[]::text[]) AS phone_numbers,
         mc.created_at,
         latest_follow_up.status AS current_status
       FROM my_contacts mc
       LEFT JOIN LATERAL (
         SELECT f.status
         FROM follow_ups f
         WHERE f.contact_type = 'my_contact'
           AND f.contact_id::text = mc.id::text
         ORDER BY f.created_at DESC, f.follow_up_date DESC NULLS LAST, f.id DESC
         LIMIT 1
       ) latest_follow_up ON TRUE
       WHERE mc.company_id = $1::uuid
         AND (
           mc.created_by = $2
           OR $2::uuid = ANY(COALESCE(mc.accessibility, ARRAY[]::uuid[]))
           OR EXISTS (
             WITH RECURSIVE manager_chain AS (
               SELECT u.id, u.manager_id
               FROM users u
               WHERE u.id = mc.created_by
               UNION ALL
               SELECT manager_user.id, manager_user.manager_id
               FROM users manager_user
               INNER JOIN manager_chain mc_chain ON manager_user.id = mc_chain.manager_id
             )
             SELECT 1
             FROM manager_chain
             WHERE id = $2
           )
         )
       ORDER BY mc.created_at DESC`,
      [companyId, currentUser?.id ?? null],
    );

    return {
      organization_contacts: organizationContactsResult.rows,
      organization_contacts_count: organizationContactsResult.rows.length,
      my_contacts: myContactsResult.rows,
      my_contacts_count: myContactsResult.rows.length,
      contacts_count:
        organizationContactsResult.rows.length + myContactsResult.rows.length,
    };
  };

  return {
    findById,
    findByName,
    findByAnyEmail,
    findByAnyPhone,
    create,
    findOrCreate,
    update,
    findAll,
    getCount,
    getSummary,
    softDelete,
    findVisibleContactsByCompanyId,
  };
};

const COMPANY_CRUD_COLUMNS = `
  id,
  name,
  website,
  logo,
  address_line_1,
  address_line_2,
  city,
  state,
  pin_code,
  emails,
  phones,
  created_by,
  created_at,
  updated_at
`;


const mapCompanyCrudRow = (row: CompanyCrudRow) => row as any;


export const makeCompanyCrudModel = ({
  Database,
  uuidv7,
  cacheDel,
  cacheDelByPattern,
}: CompanyCrudModelDependencies) => {
  const invalidateLinkedContactCaches = async (companyId?: string) => {
    if (!companyId) {
      return;
    }

    const contactResult = await Database.query<{ id: string }>(
      `SELECT id
       FROM contacts
       WHERE company_id = $1`,
      [companyId],
    );

    await Promise.all(
      contactResult.rows.map((row) => cacheDel?.(`contact:${row.id}`)),
    );
    await cacheDelByPattern?.("contacts:list:*");
  };

  const invalidateCompanyCaches = async (id?: string, name?: string | null) => {
    if (id) {
      await cacheDel?.(`company:${id}`);
    }
    if (name) {
      await cacheDel?.(`company:name:${String(name).toLowerCase()}`);
    }
    await cacheDelByPattern?.("companies:list:*");
    await invalidateLinkedContactCaches(id);
  };

  const hasSoftDeleteColumns = async () => {
    const result = await Database.query<{ has_deleted_at: boolean; has_deleted_by: boolean }>(
      `SELECT
         EXISTS (
           SELECT 1
           FROM information_schema.columns
           WHERE table_name = 'companies'
             AND column_name = 'deleted_at'
         ) AS has_deleted_at,
         EXISTS (
           SELECT 1
           FROM information_schema.columns
           WHERE table_name = 'companies'
             AND column_name = 'deleted_by'
         ) AS has_deleted_by`,
    );

    return (
      Boolean(result.rows[0]?.has_deleted_at) &&
      Boolean(result.rows[0]?.has_deleted_by)
    );
  };

  const findById = async (id: string) => {
    const softDeleteCondition = (await hasSoftDeleteColumns())
      ? "AND deleted_at IS NULL"
      : "";

    const result = await Database.query<CompanyCrudRow>(
      `SELECT ${COMPANY_CRUD_COLUMNS}
       FROM companies
       WHERE id = $1
         ${softDeleteCondition}
       LIMIT 1`,
      [id],
    );

    return result.rows[0] ? mapCompanyCrudRow(result.rows[0]) : null;
  };

  const findByName = async (name: string) => {
    const softDeleteCondition = (await hasSoftDeleteColumns())
      ? "AND deleted_at IS NULL"
      : "";

    const result = await Database.query<Pick<CompanyCrudRow, "id" | "name">>(
      `SELECT id, name
       FROM companies
       WHERE LOWER(name) = LOWER($1)
         ${softDeleteCondition}
       LIMIT 1`,
      [name.trim()],
    );

    return result.rows[0] ?? null;
  };

  const findByWebsite = async (website: string) => {
    const softDeleteCondition = (await hasSoftDeleteColumns())
      ? "AND deleted_at IS NULL"
      : "";

    const result = await Database.query<Pick<CompanyCrudRow, "id" | "name" | "website">>(
      `SELECT id, name, website
       FROM companies
       WHERE LOWER(TRIM(TRAILING '/' FROM COALESCE(website, ''))) =
             LOWER(TRIM(TRAILING '/' FROM $1))
         AND COALESCE(website, '') <> ''
         ${softDeleteCondition}
       LIMIT 1`,
      [website.trim()],
    );

    return result.rows[0] ?? null;
  };

  const findByAnyEmail = async (emails: string[], excludeCompanyId?: string) => {
    if (emails.length === 0) {
      return null;
    }

    const softDeleteCondition = (await hasSoftDeleteColumns())
      ? "AND deleted_at IS NULL"
      : "";
    const excludeCompanyCondition = excludeCompanyId
      ? "AND id <> $2"
      : "";

    const result = await Database.query<Pick<CompanyCrudRow, "id" | "name" | "emails">>(
      `SELECT id, name, emails
       FROM companies
       WHERE EXISTS (
         SELECT 1
         FROM unnest(COALESCE(emails, ARRAY[]::text[])) AS existing_email
         WHERE LOWER(existing_email) = ANY($1::text[])
       )
         ${excludeCompanyCondition}
         ${softDeleteCondition}
       LIMIT 1`,
      excludeCompanyId ? [emails, excludeCompanyId] : [emails],
    );

    return result.rows[0] ?? null;
  };

  const findByAnyPhone = async (phones: string[], excludeCompanyId?: string) => {
    if (phones.length === 0) {
      return null;
    }

    const softDeleteCondition = (await hasSoftDeleteColumns())
      ? "AND deleted_at IS NULL"
      : "";
    const excludeCompanyCondition = excludeCompanyId
      ? "AND id <> $2"
      : "";

    const result = await Database.query<Pick<CompanyCrudRow, "id" | "name" | "phones">>(
      `SELECT id, name, phones
       FROM companies
       WHERE EXISTS (
         SELECT 1
         FROM unnest(COALESCE(phones, ARRAY[]::text[])) AS existing_phone
         WHERE BTRIM(existing_phone) = ANY($1::text[])
       )
         ${excludeCompanyCondition}
         ${softDeleteCondition}
       LIMIT 1`,
      excludeCompanyId ? [phones, excludeCompanyId] : [phones],
    );

    return result.rows[0] ?? null;
  };

  const create = async (data: CompanyCrudCreateInput) => {
    const id = uuidv7();
    const now = new Date();

    const result = await Database.query<CompanyCrudRow>(
      `INSERT INTO companies (
        id,
        name,
        website,
        logo,
        address_line_1,
        address_line_2,
        city,
        state,
        pin_code,
        emails,
        phones,
        created_by,
        created_at,
        updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14
      )
      RETURNING ${COMPANY_CRUD_COLUMNS}`,
      [
        id,
        data.name,
        data.website ?? null,
        data.logo ?? null,
        data.address?.address_line_1 ?? null,
        data.address?.address_line_2 ?? null,
        data.address?.city ?? null,
        data.address?.state ?? null,
        data.address?.pin_code ?? null,
        data.emails ?? [],
        data.phones ?? [],
        data.created_by,
        now,
        null,
      ],
    );

    const created = result.rows[0] ? mapCompanyCrudRow(result.rows[0]) : null;
    if (created) {
      await invalidateCompanyCaches(created.id, created.name);
    }
    return created;
  };

  const update = async (id: string, data: CompanyCrudUpdateInput) => {
    const softDeleteCondition = (await hasSoftDeleteColumns())
      ? "AND deleted_at IS NULL"
      : "";
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      setClauses.push(`name = $${paramIndex++}`);
      values.push(data.name);
    }
    if (data.website !== undefined) {
      setClauses.push(`website = $${paramIndex++}`);
      values.push(data.website);
    }
    if (data.logo !== undefined) {
      setClauses.push(`logo = $${paramIndex++}`);
      values.push(data.logo);
    }
    if (data.address?.address_line_1 !== undefined) {
      setClauses.push(`address_line_1 = $${paramIndex++}`);
      values.push(data.address.address_line_1);
    }
    if (data.address?.address_line_2 !== undefined) {
      setClauses.push(`address_line_2 = $${paramIndex++}`);
      values.push(data.address.address_line_2);
    }
    if (data.address?.city !== undefined) {
      setClauses.push(`city = $${paramIndex++}`);
      values.push(data.address.city);
    }
    if (data.address?.state !== undefined) {
      setClauses.push(`state = $${paramIndex++}`);
      values.push(data.address.state);
    }
    if (data.address?.pin_code !== undefined) {
      setClauses.push(`pin_code = $${paramIndex++}`);
      values.push(data.address.pin_code);
    }
    if (data.emails !== undefined) {
      setClauses.push(`emails = $${paramIndex++}`);
      values.push(data.emails);
    }
    if (data.phones !== undefined) {
      setClauses.push(`phones = $${paramIndex++}`);
      values.push(data.phones);
    }
    if (data.updated_by !== undefined) {
      setClauses.push(`updated_by = $${paramIndex++}`);
      values.push(data.updated_by);
    }

    setClauses.push(`updated_at = $${paramIndex++}`);
    values.push(new Date());

    values.push(id);

    const result = await Database.query<CompanyCrudRow>(
      `UPDATE companies
       SET ${setClauses.join(", ")}
       WHERE id = $${paramIndex}
         ${softDeleteCondition}
       RETURNING ${COMPANY_CRUD_COLUMNS}`,
      values,
    );

    const updated = result.rows[0] ? mapCompanyCrudRow(result.rows[0]) : null;
    if (updated) {
      await invalidateCompanyCaches(updated.id, updated.name);
    }
    return updated;
  };

  const getProjectSummary = async (companyId: string) => {
    const softDeleteCondition = (await hasSoftDeleteColumns())
      ? "AND c.deleted_at IS NULL"
      : "";

    const result = await Database.query<CompanyProjectSummaryRow>(
      `SELECT
         COUNT(p.id)::int AS total_projects,
         COUNT(
           CASE
             WHEN p.commissioning_date IS NOT NULL
               OR LOWER(COALESCE(s.name, '')) = 'commissioning'
             THEN 1
           END
         )::int AS completed_projects,
         COUNT(
           CASE
             WHEN p.id IS NOT NULL
               AND p.commissioning_date IS NULL
               AND LOWER(COALESCE(s.name, '')) <> 'commissioning'
             THEN 1
           END
         )::int AS running_projects
       FROM companies c
       LEFT JOIN projects p
         ON p.company_id = c.id
        AND p.is_active = true
       LEFT JOIN stages s
         ON s.id = p.stage_id
       WHERE c.id = $1
         ${softDeleteCondition}
       GROUP BY c.id`,
      [companyId],
    );

    return (
      result.rows[0] ?? {
        total_projects: 0,
        completed_projects: 0,
        running_projects: 0,
      }
    );
  };
  return {
    findById,
    findByName,
    findByWebsite,
    findByAnyEmail,
    findByAnyPhone,
    create,
    update,
    getProjectSummary,
  };
};

export default makeCompanyModel;
