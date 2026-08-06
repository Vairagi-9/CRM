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

interface LeadCreateInput {
  contact_id: string;
  contact_type?: string | null;
  status: string;
  description?: string | null;
  accessibility?: string[];
  assigned_users?: string[];
  created_by: string;
  updated_by?: string | null;
}

interface LeadModelDependencies {
  Database: DatabaseLike;
  uuidv7: () => string;
}

type LeadStatusBucket = {
  total: number;
  leads: Array<{ id: string; created_by: string | null }>;
};

type LeadStatusGroupedStats = Record<string, LeadStatusBucket>;

const makeLeadModel = ({ Database, uuidv7 }: LeadModelDependencies) => {
  const leadCompanyNameExpression = `
         COALESCE(
           company.name,
           NULLIF(BTRIM(fc.metadata ->> 'company_name'), ''),
           NULLIF(BTRIM(c.metadata ->> 'company_name'), ''),
           NULLIF(BTRIM(mc.metadata ->> 'company_name'), '')
         )
  `;

  const leadContactSelect = `
         l.id,
         l.contact_id,
         COALESCE(l.contact_type, 'file_contact') AS contact_type,
         l.priority,
         l.status,
         l.description,
         l.accessibility,
         l.assigned_users,
         l.created_at,
         l.created_by,
         creator.full_name AS created_by_name,
         l.updated_at,
         l.updated_by,
         updater.full_name AS updated_by_name,
         fc.import_file_id,
         COALESCE(fc.name, c.name, mc.name) AS contact_name,
         COALESCE(fc.notes, c.notes, mc.notes) AS notes,
         COALESCE(fc.company_id, c.company_id, mc.company_id) AS company_id,
         ${leadCompanyNameExpression} AS company_name,
         COALESCE(fc.email, c.emails, mc.email, ARRAY[]::text[]) AS email,
         COALESCE(fc.phone_no, c.phone_numbers, mc.phone_no, ARRAY[]::text[]) AS phone_no,
         COALESCE(fc.designation, c.designation, mc.designation) AS designation,
         COALESCE(fc.city, c.city, mc.city) AS city,
         COALESCE(fc.state, c.state, mc.state) AS state,
         COALESCE(fc.pin, c.pin_code, mc.pin) AS pin,
         COALESCE(fc.metadata, c.metadata, mc.metadata, '{}'::jsonb) AS metadata
  `;

  const leadContactJoins = `
       LEFT JOIN file_contacts fc
         ON COALESCE(l.contact_type, 'file_contact') = 'file_contact'
        AND fc.id::text = l.contact_id
        AND fc.deleted_at IS NULL
       LEFT JOIN contacts c
         ON l.contact_type = 'organization'
        AND c.id::text = l.contact_id
       LEFT JOIN my_contacts mc
         ON l.contact_type = 'my_contact'
        AND mc.id::text = l.contact_id
        AND mc.deleted_at IS NULL
       LEFT JOIN companies company
         ON company.id = COALESCE(fc.company_id, c.company_id, mc.company_id)
       LEFT JOIN users creator
         ON creator.id = l.created_by
       LEFT JOIN users updater
         ON updater.id = l.updated_by
  `;

  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT
         ${leadContactSelect}
       FROM leads l
       ${leadContactJoins}
       WHERE l.id = $1`,
      [id],
    );

    return result.rows[0] ?? null;
  };

  const findByContactIds = async (contactIds: string[]) => {
    if (!contactIds.length) {
      return [];
    }

    const result = await Database.query(
      `SELECT *
       FROM leads
       WHERE contact_id = ANY($1::text[])`,
      [contactIds],
    );

    return result.rows;
  };

  const createMany = async (rows: LeadCreateInput[], transaction?: any) => {
    if (!rows.length) {
      return [];
    }

    const insertedRows: Array<{ id: string; contact_id: string }> = [];

    for (const row of rows) {
      const result = await Database.query<{ id: string; contact_id: string }>(
        `INSERT INTO leads (
           id,
           contact_id,
           contact_type,
           status,
           description,
           accessibility,
           assigned_users,
           created_at,
           created_by,
           updated_at,
           updated_by
         )
         VALUES (
           $1::uuid,
           $2::text,
           $3::text,
           $4::text,
           $5::text,
           $6::text[],
           $7::uuid[],
           CURRENT_TIMESTAMP,
           $8::uuid,
           CURRENT_TIMESTAMP,
           $8::uuid
         )
         RETURNING id, contact_id`,
        [
          uuidv7(),
          row.contact_id,
          row.contact_type ?? "file_contact",
          row.status,
          row.description ?? null,
          row.accessibility ?? ["me"],
          row.assigned_users ?? [],
          row.created_by,
        ],
        transaction,
      );

      if (result.rows[0]) {
        insertedRows.push(result.rows[0]);
      }
    }

    return insertedRows;
  };

  const list = async (filters: {
    search?: string;
    status?: string;
    priority?: string;
    contact_type?: string;
    company_id?: string;
    company_name?: string;
    city?: string;
    state?: string;
    designation?: string;
    created_by?: string;
    accessible_to_user_id?: string;
    accessibility?: string[];
    assigned_to?: string;
    accessible_to?: string;
    created_at?: string;
    created_at_from?: string;
    created_at_to?: string;
    has_email?: boolean;
    has_phone?: boolean;
    is_transferred?: boolean;
    page: number;
    limit: number;
  }) => {
    const values: unknown[] = [];
    const conditions = ["1 = 1"];

    if (filters.search) {
      values.push(`%${filters.search}%`);
      conditions.push(`(
        COALESCE(fc.name, c.name, mc.name) ILIKE $${values.length}
        OR COALESCE(fc.notes, c.notes, mc.notes, '') ILIKE $${values.length}
        OR COALESCE(${leadCompanyNameExpression}, '') ILIKE $${values.length}
        OR COALESCE(l.description, '') ILIKE $${values.length}
        OR EXISTS (
          SELECT 1 FROM unnest(COALESCE(fc.email, c.emails, mc.email, ARRAY[]::text[])) AS e
          WHERE e ILIKE $${values.length}
        )
        OR EXISTS (
          SELECT 1 FROM unnest(COALESCE(fc.phone_no, c.phone_numbers, mc.phone_no, ARRAY[]::text[])) AS p
          WHERE p ILIKE $${values.length}
        )
      )`);
    }

    if (filters.status) {
      values.push(filters.status);
      conditions.push(`l.status = $${values.length}`);
    }

    if (filters.priority) {
      values.push(filters.priority);
      conditions.push(`l.priority = $${values.length}::lead_priority_enum`);
    }

    if (filters.contact_type) {
      values.push(filters.contact_type);
      conditions.push(`COALESCE(l.contact_type, 'file_contact') = $${values.length}`);
    }

    if (filters.company_id) {
      values.push(filters.company_id);
      conditions.push(`COALESCE(fc.company_id, c.company_id, mc.company_id) = $${values.length}::uuid`);
    }

    if (filters.company_name) {
      values.push(`%${filters.company_name}%`);
      conditions.push(`${leadCompanyNameExpression} ILIKE $${values.length}`);
    }

    if (filters.city) {
      values.push(`%${filters.city}%`);
      conditions.push(`COALESCE(fc.city, c.city, mc.city) ILIKE $${values.length}`);
    }

    if (filters.state) {
      values.push(`%${filters.state}%`);
      conditions.push(`COALESCE(fc.state, c.state, mc.state) ILIKE $${values.length}`);
    }

    if (filters.designation) {
      values.push(`%${filters.designation}%`);
      conditions.push(`COALESCE(fc.designation, c.designation, mc.designation) ILIKE $${values.length}`);
    }

    if (filters.created_by) {
      values.push(filters.created_by);
      conditions.push(`l.created_by = $${values.length}::uuid`);
    }

    // Accessibility filter - check if any value in filter array matches any value in accessibility array
    if (filters.accessibility && Array.isArray(filters.accessibility) && filters.accessibility.length > 0) {
      values.push(filters.accessibility);
      conditions.push(`l.accessibility && $${values.length}::text[]`);
    }

    // Assigned to filter - check if user is in assigned_users array
    if (filters.assigned_to) {
      values.push(filters.assigned_to);
      conditions.push(`$${values.length}::uuid = ANY(COALESCE(l.assigned_users, ARRAY[]::uuid[]))`);
    }

    if (filters.accessible_to_user_id) {
      values.push(filters.accessible_to_user_id);
      const userParam = `$${values.length}`;
      conditions.push(`(
        'all' = ANY(COALESCE(l.accessibility, ARRAY[]::text[]))
        OR l.created_by = ${userParam}::uuid
        OR ${userParam}::text = ANY(COALESCE(l.accessibility, ARRAY[]::text[]))
        OR ${userParam}::uuid = ANY(COALESCE(l.assigned_users, ARRAY[]::uuid[]))
      )`);
    }

    if (filters.accessible_to) {
      values.push(filters.accessible_to);
      const userParam = `$${values.length}`;
      conditions.push(`(
        'all' = ANY(COALESCE(l.accessibility, ARRAY[]::text[]))
        OR l.created_by = ${userParam}::uuid
        OR (
          'selected' = ANY(COALESCE(l.accessibility, ARRAY[]::text[]))
          AND ${userParam}::text = ANY(COALESCE(l.accessibility, ARRAY[]::text[]))
        )
        OR ${userParam}::uuid = ANY(COALESCE(l.assigned_users, ARRAY[]::uuid[]))
      )`);
    }

    if (filters.created_at) {
      values.push(filters.created_at);
      conditions.push(`l.created_at >= $${values.length}::date`);
      conditions.push(`l.created_at < ($${values.length}::date + INTERVAL '1 day')`);
    } else if (filters.created_at_from) {
      values.push(filters.created_at_from);
      conditions.push(`l.created_at >= $${values.length}::date`);
    }

    if (!filters.created_at && filters.created_at_to) {
      values.push(filters.created_at_to);
      conditions.push(`l.created_at < ($${values.length}::date + INTERVAL '1 day')`);
    }

    if (filters.has_email === true) {
      conditions.push(`array_length(COALESCE(fc.email, c.emails, mc.email, ARRAY[]::text[]), 1) > 0`);
    } else if (filters.has_email === false) {
      conditions.push(`array_length(COALESCE(fc.email, c.emails, mc.email, ARRAY[]::text[]), 1) IS NULL`);
    }

    if (filters.has_phone === true) {
      conditions.push(`array_length(COALESCE(fc.phone_no, c.phone_numbers, mc.phone_no, ARRAY[]::text[]), 1) > 0`);
    } else if (filters.has_phone === false) {
      conditions.push(`array_length(COALESCE(fc.phone_no, c.phone_numbers, mc.phone_no, ARRAY[]::text[]), 1) IS NULL`);
    }

    if (filters.is_transferred === true) {
      conditions.push(`fc.import_file_id IS NOT NULL`);
    } else if (filters.is_transferred === false) {
      conditions.push(`fc.import_file_id IS NULL`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;
    const offset = (filters.page - 1) * filters.limit;

    const countResult = await Database.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM leads l
       ${leadContactJoins}
       ${whereClause}`,
      values,
    );

    values.push(filters.limit, offset);

    const result = await Database.query(
      `SELECT
         ${leadContactSelect}
       FROM leads l
       ${leadContactJoins}
       ${whereClause}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    );

    return {
      items: result.rows,
      total: countResult.rows[0]?.total ?? 0,
    };
  };

  return {
    findById,
    findByContactIds,
    createMany,
    list,
    update: async (id: string, data: {
      description?: string;
      accessibility?: string[];
      assigned_users?: string[];
      priority?: "low" | "medium" | "high";
      updated_by: string;
    }) => {
      const updates: string[] = [];
      const values: unknown[] = [];

      if (data.description !== undefined) {
        values.push(data.description === "" ? null : data.description);
        updates.push(`description = $${values.length}`);
      }

      if (data.accessibility !== undefined) {
        values.push(data.accessibility);
        updates.push(`accessibility = $${values.length}::text[]`);
      }

      if (data.assigned_users !== undefined) {
        values.push(data.assigned_users);
        updates.push(`assigned_users = $${values.length}::uuid[]`);
      }

      if (data.priority !== undefined) {
        values.push(data.priority);
        updates.push(`priority = $${values.length}::lead_priority_enum`);
      }

      if (updates.length === 0) {
        return await findById(id);
      }

      values.push(data.updated_by);
      updates.push(`updated_by = $${values.length}`);
      updates.push(`updated_at = CURRENT_TIMESTAMP`);

      values.push(id);

      const result = await Database.query(
        `UPDATE leads
         SET ${updates.join(", ")}
         WHERE id = $${values.length}
         RETURNING id`,
        values,
      );

      if (!result.rows[0]) {
        return null;
      }

      return await findById(id);
    },
    delete: async (id: string) => {
      const result = await Database.query(
        `DELETE FROM leads
         WHERE id = $1
         RETURNING id`,
        [id],
      );

      return Boolean(result.rows[0]);
    },
    getStatusGroupedStats: async ({
      currentUserId,
      scope,
      visibility,
      accessModes,
    }: {
      currentUserId: string;
      scope: "all" | "mylead";
      visibility?: "all" | "team" | "self";
      accessModes?: Array<"own" | "accessible" | "assigned" | "team">;
    }): Promise<LeadStatusGroupedStats> => {
      const values: unknown[] = [];
      const conditions: string[] = ["1 = 1"];

      const resolvedVisibility: "all" | "team" | "self" =
        visibility ?? (scope === "mylead" ? "self" : "self");

      const needsUserFilter = resolvedVisibility !== "all";
      const userIdParam = needsUserFilter ? `$${values.push(currentUserId)}` : null;

      const defaultAccessModes: Array<"own" | "accessible" | "assigned" | "team"> =
        resolvedVisibility === "team"
          ? ["own", "accessible", "assigned", "team"]
          : ["own", "accessible", "assigned"];

      const resolvedAccessModes =
        Array.isArray(accessModes) && accessModes.length > 0 ? accessModes : defaultAccessModes;

      if (resolvedVisibility !== "all") {
        const modeClauses: string[] = [];

        if (resolvedAccessModes.includes("own")) {
          modeClauses.push(`l.created_by = ${userIdParam}::uuid`);
        }

        if (resolvedAccessModes.includes("accessible")) {
          modeClauses.push(
            `${userIdParam}::text = ANY(COALESCE(l.accessibility, ARRAY[]::text[]))`,
          );
        }

        if (resolvedAccessModes.includes("assigned")) {
          modeClauses.push(
            `${userIdParam}::uuid = ANY(COALESCE(l.assigned_users, ARRAY[]::uuid[]))`,
          );
        }

        if (resolvedAccessModes.includes("team")) {
          modeClauses.push(`EXISTS (
              WITH RECURSIVE manager_chain AS (
                SELECT u.id, u.manager_id
                FROM users u
                WHERE u.id = l.created_by
                UNION ALL
                SELECT manager_user.id, manager_user.manager_id
                FROM users manager_user
                INNER JOIN manager_chain mc ON manager_user.id = mc.manager_id
              )
              SELECT 1
              FROM manager_chain
              WHERE id = ${userIdParam}::uuid
              LIMIT 1
            )`);
        }

        conditions.push(modeClauses.length > 0 ? `(${modeClauses.join(" OR ")})` : "1 = 0");
      }

      const whereClause = `WHERE ${conditions.join(" AND ")}`;

      const result = await Database.query<{
        status: string;
        total: number;
        lead_ids: string[];
        leads: Array<{ id: string; created_by: string | null }>;
      }>(
        `SELECT
           COALESCE(l.status, 'unknown') AS status,
           COUNT(*)::int AS total,
           COALESCE(
             JSONB_AGG(
               JSONB_BUILD_OBJECT(
                 'id', l.id::text,
                 'created_by', CASE WHEN l.created_by IS NULL THEN NULL ELSE l.created_by::text END,
                 'contact_name' , COALESCE(fc.name,c.name , mc.name),
                 'company_name' , ${leadCompanyNameExpression},
                 'status',l.status
               )
               ORDER BY l.created_at DESC, l.id DESC
             ),
             '[]'::jsonb
           ) AS leads
         FROM leads l
         ${leadContactJoins}
         ${whereClause}
         GROUP BY COALESCE(l.status, 'unknown')`,
        values,
      );

      return result.rows.reduce((acc, row) => {
        const status = String(row.status ?? "unknown");
        acc[status] = {
          total: Number(row.total ?? 0),
          leads: Array.isArray(row.leads) ? row.leads.map((item: any) => ({
            id: String(item?.id ?? ""),
            created_by:
              item?.created_by == null
                ? null
                : String(item.created_by),

            contact_name:
              item?.contact_name == null
                ? null
                : String(item.contact_name),

            company_name:
              item?.company_name == null
                ? null
                : String(item.company_name),

            status:
              item?.status == null
                ? null
                : String(item.status),
          }))
            .filter((item: any) => Boolean(item.id))
        : [],
        };
        return acc;
      }, {} as LeadStatusGroupedStats);
    },
    syncStatus: async (id: string, status: string, updatedBy: string) => {
      // Sync status only for the specific lead
      // This does NOT affect the underlying contact (file_contact, organization, my_contact)
      const result = await Database.query(
        `UPDATE leads
         SET status = $1,
             updated_by = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING id, contact_id, contact_type`,
        [status, updatedBy, id],
      );

      return result.rows[0] ?? null;
    },
  };
};

export default makeLeadModel;
