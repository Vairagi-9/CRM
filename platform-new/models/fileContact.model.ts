import { canUpdateFileContactStatus } from "../usecase/importFile/importFileStatus";
import { FILE_CONTACT_METADATA_FIELD_ORDER_KEY } from "../usecase/importFile/importFile.constants";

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

interface FileContactCreateInput {
  name: string;
  notes?: string | null;
  company_id?: string | null;
  email?: string[];
  phone_no?: string[];
  designation?: string | null;
  city?: string | null;
  state?: string | null;
  pin?: string | null;
  metadata?: Record<string, unknown>;
  import_file_id: string;
  status?: string | null;
  created_by: string;
  updated_by?: string | null;
}

interface FileContactModelDependencies {
  Database: DatabaseLike;
  uuidv7: () => string;
}

const makeFileContactModel = ({ Database, uuidv7 }: FileContactModelDependencies) => {
  const isDateOnlyFilter = (value?: string) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? "");
  const companyNameSelect = "COALESCE(company.name, NULLIF(BTRIM(fc.metadata ->> 'company_name'), '')) AS company_name";
  const companyNameSearchExpression = "COALESCE(company.name, NULLIF(BTRIM(fc.metadata ->> 'company_name'), ''))";

  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT
         fc.id,
         fc.name,
         fc.notes,
         fc.company_id,
         ${companyNameSelect},
         fc.email,
         fc.phone_no,
         fc.designation,
         fc.city,
         fc.state,
         fc.pin,
         fc.metadata,
         fc.import_file_id,
         fc.status,
         fc.created_by,
         creator.full_name AS created_by_name,
         fc.updated_by,
         updater.full_name AS updated_by_name,
         fc.created_at,
         fc.updated_at
       FROM file_contacts fc
       LEFT JOIN companies company ON company.id = fc.company_id
       LEFT JOIN users creator ON creator.id = fc.created_by
       LEFT JOIN users updater ON updater.id = fc.updated_by
       WHERE fc.id::text = $1
         AND fc.deleted_at IS NULL
       LIMIT 1`,
      [id],
    );

    return result.rows[0] ?? null;
  };

  const createMany = async (rows: FileContactCreateInput[], transaction?: any) => {
    if (rows.length === 0) {
      return [];
    }

    const CHUNK_SIZE = 250;
    const insertChunks = async (chunkRows: FileContactCreateInput[]) => {
      const values: unknown[] = [];
      const placeholders = chunkRows.map((row, index) => {
        const base = index * 13;
        values.push(
          uuidv7(),
          row.name,
          row.notes ?? null,
          row.company_id ?? null,
          row.email ?? [],
          row.phone_no ?? [],
          row.designation ?? null,
          row.city ?? null,
          row.state ?? null,
          row.pin ?? null,
          row.metadata ?? {},
          row.import_file_id,
          row.status ?? "new",
        );

        return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}::jsonb, $${base + 12}, $${base + 13}, CURRENT_TIMESTAMP, $${chunkRows.length * 13 + 1}, NULL, NULL)`;
      });

      values.push(chunkRows[0]?.created_by ?? null);

      const result = await Database.query<{ id: string }>(
        `INSERT INTO file_contacts (
           id,
           name,
           notes,
           company_id,
           email,
           phone_no,
           designation,
           city,
           state,
           pin,
           metadata,
           import_file_id,
           status,
           created_at,
           created_by,
           updated_at,
           updated_by
         )
         VALUES ${placeholders.join(", ")}
         RETURNING id`,
        values,
        transaction,
      );

      return result.rows;
    };

    const createdRows: { id: string }[] = [];
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      const insertedRows = await insertChunks(chunk);
      createdRows.push(...insertedRows);
    }

    return createdRows;
  };

  const listByImportFileId = async (
    importFileId: string,
    filters: {
      search?: string;
      status?: string;
      company_id?: string;
      company_name?: string;
      city?: string;
      state?: string;
      designation?: string;
      created_by?: string;
      start_date?: string;
      end_date?: string;
      has_email?: boolean;
      has_phone?: boolean;
      is_transferred_to_lead?: boolean;
      page: number;
      limit: number;
    },
  ) => {
    const values: unknown[] = [importFileId];
    const conditions = [`fc.import_file_id = $1`, `fc.deleted_at IS NULL`];

    if (filters.search) {
      values.push(`%${filters.search}%`);
      conditions.push(`(
        fc.name ILIKE $${values.length}
        OR COALESCE(fc.notes, '') ILIKE $${values.length}
        OR COALESCE(${companyNameSearchExpression}, '') ILIKE $${values.length}
        OR EXISTS (
          SELECT 1 FROM unnest(fc.email) AS e
          WHERE e ILIKE $${values.length}
        )
        OR EXISTS (
          SELECT 1 FROM unnest(fc.phone_no) AS p
          WHERE p ILIKE $${values.length}
        )
      )`);
    }

    if (filters.status) {
      values.push(filters.status);
      conditions.push(`fc.status = $${values.length}`);
    }

    if (filters.company_id) {
      values.push(filters.company_id);
      conditions.push(`fc.company_id = $${values.length}::uuid`);
    }

    if (filters.company_name) {
      values.push(`%${filters.company_name}%`);
      conditions.push(`${companyNameSearchExpression} ILIKE $${values.length}`);
    }

    if (filters.city) {
      values.push(`%${filters.city}%`);
      conditions.push(`fc.city ILIKE $${values.length}`);
    }

    if (filters.state) {
      values.push(`%${filters.state}%`);
      conditions.push(`fc.state ILIKE $${values.length}`);
    }

    if (filters.designation) {
      values.push(`%${filters.designation}%`);
      conditions.push(`fc.designation ILIKE $${values.length}`);
    }

    if (filters.created_by) {
      values.push(filters.created_by);
      conditions.push(`fc.created_by = $${values.length}::uuid`);
    }

    if (filters.start_date) {
      values.push(filters.start_date);
      conditions.push(
        isDateOnlyFilter(filters.start_date)
          ? `fc.created_at >= $${values.length}::date`
          : `fc.created_at >= $${values.length}::timestamptz`,
      );
    }

    if (filters.end_date) {
      values.push(filters.end_date);
      conditions.push(
        isDateOnlyFilter(filters.end_date)
          ? `fc.created_at < ($${values.length}::date + INTERVAL '1 day')`
          : `fc.created_at <= $${values.length}::timestamptz`,
      );
    }

    if (filters.has_email === true) {
      conditions.push(`array_length(fc.email, 1) > 0`);
    } else if (filters.has_email === false) {
      conditions.push(`array_length(fc.email, 1) IS NULL`);
    }

    if (filters.has_phone === true) {
      conditions.push(`array_length(fc.phone_no, 1) > 0`);
    } else if (filters.has_phone === false) {
      conditions.push(`array_length(fc.phone_no, 1) IS NULL`);
    }

    if (filters.is_transferred_to_lead === true) {
      conditions.push(`EXISTS (
        SELECT 1
        FROM leads l
        WHERE l.contact_id = fc.id::text
          AND COALESCE(l.contact_type, 'file_contact') = 'file_contact'
      )`);
    } else if (filters.is_transferred_to_lead === false) {
      conditions.push(`NOT EXISTS (
        SELECT 1
        FROM leads l
        WHERE l.contact_id = fc.id::text
          AND COALESCE(l.contact_type, 'file_contact') = 'file_contact'
      )`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;
    const offset = (filters.page - 1) * filters.limit;

    const countResult = await Database.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM file_contacts fc
       LEFT JOIN companies company ON company.id = fc.company_id
       ${whereClause}`,
      values,
    );

    values.push(filters.limit, offset);

    const dataResult = await Database.query(
      `SELECT
         fc.id,
         fc.name,
         fc.notes,
         fc.company_id,
         ${companyNameSelect},
         fc.email,
         fc.phone_no,
         fc.designation,
         fc.city,
         fc.state,
         fc.pin,
           fc.metadata,
         fc.import_file_id,
         fc.status,
         fc.created_by,
         creator.full_name AS created_by_name,
         fc.updated_by,
         updater.full_name AS updated_by_name,
         fc.created_at,
         fc.updated_at,
         EXISTS (
           SELECT 1
           FROM leads l
           WHERE l.contact_id = fc.id::text
             AND COALESCE(l.contact_type, 'file_contact') = 'file_contact'
         ) AS is_transferred_to_lead
       FROM file_contacts fc
       LEFT JOIN companies company ON company.id = fc.company_id
       LEFT JOIN users creator ON creator.id = fc.created_by
       LEFT JOIN users updater ON updater.id = fc.updated_by
       ${whereClause}
       ORDER BY fc.created_at ASC, fc.id ASC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    );

    return {
      items: dataResult.rows,
      total: countResult.rows[0]?.total ?? 0,
    };
  };

  const findByIds = async (ids: string[]) => {
    if (!ids.length) {
      return [];
    }

    const result = await Database.query(
      `SELECT
         fc.id,
         fc.name,
         fc.notes,
         fc.company_id,
         ${companyNameSelect},
         fc.email,
         fc.phone_no,
         fc.designation,
         fc.city,
         fc.state,
         fc.pin,
         fc.metadata,
         fc.import_file_id,
         fc.status,
         fc.created_by,
         creator.full_name AS created_by_name,
         fc.updated_by,
         updater.full_name AS updated_by_name,
         fc.created_at,
         fc.updated_at
       FROM file_contacts fc
       LEFT JOIN companies company ON company.id = fc.company_id
       LEFT JOIN users creator ON creator.id = fc.created_by
       LEFT JOIN users updater ON updater.id = fc.updated_by
       WHERE fc.id = ANY($1::uuid[])
         AND fc.deleted_at IS NULL`,
      [ids],
    );

    return result.rows;
  };

  const getFieldSummaryByImportFileId = async (importFileId: string) => {
    const standardFieldOrder = [
      "name",
      "company_name",
      "designation",
      "email",
      "phone_no",
      "notes",
      "city",
      "state",
      "pin",
      "status",
    ];
    const standardResult = await Database.query<{ field_name: string; has_value: boolean }>(
      `WITH standard_fields(field_name, sort_order, has_value) AS (
         VALUES
           ('name', 1, EXISTS (
             SELECT 1 FROM file_contacts fc
             WHERE fc.import_file_id = $1 AND fc.deleted_at IS NULL AND BTRIM(COALESCE(fc.name, '')) <> ''
           )),
           ('company_name', 2, EXISTS (
             SELECT 1 FROM file_contacts fc
             LEFT JOIN companies company ON company.id = fc.company_id
             WHERE fc.import_file_id = $1
               AND fc.deleted_at IS NULL
               AND BTRIM(COALESCE(company.name, fc.metadata ->> 'company_name', '')) <> ''
           )),
           ('designation', 3, EXISTS (
             SELECT 1 FROM file_contacts fc
             WHERE fc.import_file_id = $1 AND fc.deleted_at IS NULL AND BTRIM(COALESCE(fc.designation, '')) <> ''
           )),
           ('email', 4, EXISTS (
             SELECT 1 FROM file_contacts fc
             WHERE fc.import_file_id = $1 AND fc.deleted_at IS NULL AND array_length(fc.email, 1) > 0
           )),
           ('phone_no', 5, EXISTS (
             SELECT 1 FROM file_contacts fc
             WHERE fc.import_file_id = $1 AND fc.deleted_at IS NULL AND array_length(fc.phone_no, 1) > 0
           )),
           ('notes', 6, EXISTS (
             SELECT 1 FROM file_contacts fc
             WHERE fc.import_file_id = $1 AND fc.deleted_at IS NULL AND BTRIM(COALESCE(fc.notes, '')) <> ''
           )),
           ('city', 7, EXISTS (
             SELECT 1 FROM file_contacts fc
             WHERE fc.import_file_id = $1 AND fc.deleted_at IS NULL AND BTRIM(COALESCE(fc.city, '')) <> ''
           )),
           ('state', 8, EXISTS (
             SELECT 1 FROM file_contacts fc
             WHERE fc.import_file_id = $1 AND fc.deleted_at IS NULL AND BTRIM(COALESCE(fc.state, '')) <> ''
           )),
           ('pin', 9, EXISTS (
             SELECT 1 FROM file_contacts fc
             WHERE fc.import_file_id = $1 AND fc.deleted_at IS NULL AND BTRIM(COALESCE(fc.pin, '')) <> ''
           )),
           ('status', 10, EXISTS (
             SELECT 1 FROM file_contacts fc
             WHERE fc.import_file_id = $1 AND fc.deleted_at IS NULL AND BTRIM(COALESCE(fc.status, '')) <> ''
           ))
       )
       SELECT field_name, has_value
       FROM standard_fields
       ORDER BY CASE WHEN has_value THEN 0 ELSE 1 END, sort_order`,
      [importFileId],
    );
    const result = await Database.query<{ metadata_field: string }>(
      `WITH ordered_fields AS (
         SELECT
           field.value AS metadata_field,
           MIN(field.ordinality)::int AS sort_order
         FROM file_contacts fc
         CROSS JOIN LATERAL jsonb_array_elements_text(
           CASE
             WHEN jsonb_typeof(fc.metadata -> $2) = 'array' THEN fc.metadata -> $2
             ELSE '[]'::jsonb
           END
         ) WITH ORDINALITY AS field(value, ordinality)
         WHERE fc.import_file_id = $1
           AND fc.deleted_at IS NULL
         GROUP BY field.value
       ),
       field_values AS (
         SELECT
           metadata_key AS metadata_field,
           BOOL_OR(
             CASE
               WHEN metadata_value IS NULL OR metadata_value = 'null'::jsonb THEN false
               WHEN jsonb_typeof(metadata_value) = 'string' THEN BTRIM(metadata_value #>> '{}') <> ''
               WHEN jsonb_typeof(metadata_value) = 'array' THEN jsonb_array_length(metadata_value) > 0
               WHEN jsonb_typeof(metadata_value) = 'object' THEN metadata_value <> '{}'::jsonb
               ELSE true
             END
           ) AS has_value
         FROM file_contacts fc
         CROSS JOIN LATERAL jsonb_each(COALESCE(fc.metadata, '{}'::jsonb)) AS metadata_entry(metadata_key, metadata_value)
         WHERE fc.import_file_id = $1
           AND fc.deleted_at IS NULL
           AND metadata_key <> $2
         GROUP BY metadata_key
       ),
       all_fields AS (
         SELECT DISTINCT metadata_key AS metadata_field
         FROM file_contacts fc
         CROSS JOIN LATERAL jsonb_object_keys(COALESCE(fc.metadata, '{}'::jsonb)) AS metadata_key
         WHERE fc.import_file_id = $1
           AND fc.deleted_at IS NULL
           AND metadata_key <> $2
       )
       SELECT all_fields.metadata_field
       FROM all_fields
       LEFT JOIN ordered_fields
         ON ordered_fields.metadata_field = all_fields.metadata_field
       LEFT JOIN field_values
         ON field_values.metadata_field = all_fields.metadata_field
       ORDER BY
         CASE WHEN COALESCE(field_values.has_value, false) THEN 0 ELSE 1 END,
         CASE WHEN ordered_fields.sort_order IS NULL THEN 1 ELSE 0 END,
         ordered_fields.sort_order,
         all_fields.metadata_field`,
      [importFileId, FILE_CONTACT_METADATA_FIELD_ORDER_KEY],
    );

    return {
      standard: standardResult.rows.length ? standardResult.rows.map((row) => row.field_name) : standardFieldOrder,
      metadata: result.rows.map((row) => row.metadata_field),
    };
  };

  const syncStatus = async (id: string, status: string, updatedBy: string) => {
    // Sync status only for the specific file_contact
    // This does NOT affect any leads created from this file_contact
    const existingContact = await findById(id);
    if (!existingContact) {
      return null;
    }

    if (!canUpdateFileContactStatus(existingContact.status as string | null | undefined, status)) {
      throw new Error("File contact status can only be new, tellicalling, follow_up, hold, or cancelled. Use the related lead for later stages.");
    }

    const result = await Database.query(
      `UPDATE file_contacts
       SET status = $1,
           updated_by = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id::text = $3
         AND deleted_at IS NULL
       RETURNING id, status, updated_by, updated_at`,
      [status, updatedBy, id],
    );

    return result.rows[0] ?? null;
  };

  const getAnalyticsByImportFileId = async (importFileId: string) => {
    const result = await Database.query(
      `WITH contact_stats AS (
         SELECT
           COUNT(*)::int AS total_contacts,
           COUNT(*) FILTER (WHERE fc.status = 'new')::int AS status_new,
           COUNT(*) FILTER (WHERE fc.status = 'tellicalling')::int AS status_tellicalling,
           COUNT(*) FILTER (WHERE fc.status = 'follow_up')::int AS status_follow_up,
           COUNT(*) FILTER (WHERE fc.status = 'opportunity')::int AS status_opportunity,
           COUNT(*) FILTER (WHERE fc.status = 'converted')::int AS status_converted,
           COUNT(*) FILTER (WHERE fc.status = 'sld')::int AS status_sld,
           COUNT(*) FILTER (WHERE fc.status = 'technical_offer')::int AS status_technical_offer,
           COUNT(*) FILTER (WHERE fc.status = 'approved')::int AS status_approved,
           COUNT(*) FILTER (WHERE fc.status = 'po')::int AS status_po,
           COUNT(*) FILTER (WHERE fc.status = 'cancelled')::int AS status_cancelled,
           COUNT(*) FILTER (WHERE array_length(fc.email, 1) > 0)::int AS contacts_with_email,
           COUNT(*) FILTER (WHERE array_length(fc.phone_no, 1) > 0)::int AS contacts_with_phone,
           COUNT(*) FILTER (WHERE BTRIM(COALESCE(company.name, fc.metadata ->> 'company_name', '')) <> '')::int AS contacts_with_company,
           COUNT(*) FILTER (WHERE fc.designation IS NOT NULL AND fc.designation != '')::int AS contacts_with_designation,
           COUNT(*) FILTER (WHERE fc.city IS NOT NULL AND fc.city != '')::int AS contacts_with_city,
           COUNT(*) FILTER (WHERE fc.state IS NOT NULL AND fc.state != '')::int AS contacts_with_state
         FROM file_contacts fc
         LEFT JOIN companies company ON company.id = fc.company_id
         WHERE fc.import_file_id = $1
           AND fc.deleted_at IS NULL
       ),
       lead_stats AS (
         SELECT
           COUNT(DISTINCT l.id)::int AS total_leads,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'new')::int AS lead_status_new,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'tellicalling')::int AS lead_status_tellicalling,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'follow_up')::int AS lead_status_follow_up,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'opportunity')::int AS lead_status_opportunity,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'converted')::int AS lead_status_converted,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'sld')::int AS lead_status_sld,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'technical_offer')::int AS lead_status_technical_offer,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'approved')::int AS lead_status_approved,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'po')::int AS lead_status_po,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'cancelled')::int AS lead_status_cancelled
         FROM file_contacts fc
         LEFT JOIN leads l ON l.contact_id = fc.id::text
           AND COALESCE(l.contact_type, 'file_contact') = 'file_contact'
         WHERE fc.import_file_id = $1
           AND fc.deleted_at IS NULL
       ),
       company_stats AS (
         SELECT
           COUNT(DISTINCT NULLIF(BTRIM(COALESCE(company.name, fc.metadata ->> 'company_name', '')), ''))::int AS unique_companies,
           COUNT(DISTINCT fc.city)::int AS unique_cities,
           COUNT(DISTINCT fc.state)::int AS unique_states,
           COUNT(DISTINCT fc.designation)::int AS unique_designations
         FROM file_contacts fc
         LEFT JOIN companies company ON company.id = fc.company_id
         WHERE fc.import_file_id = $1
           AND fc.deleted_at IS NULL
       ),
       top_companies AS (
         SELECT
           json_agg(
             json_build_object(
               'company_id', company_counts.company_id,
               'company_name', company_counts.company_name,
               'contact_count', company_counts.cnt
             ) ORDER BY company_counts.cnt DESC
           ) FILTER (WHERE company_counts.company_name IS NOT NULL) AS top_companies
         FROM (
           SELECT
             fc.company_id,
             NULLIF(BTRIM(COALESCE(company.name, fc.metadata ->> 'company_name', '')), '') AS company_name,
             COUNT(*)::int AS cnt
           FROM file_contacts fc
           LEFT JOIN companies company ON company.id = fc.company_id
           WHERE fc.import_file_id = $1
             AND fc.deleted_at IS NULL
             AND BTRIM(COALESCE(company.name, fc.metadata ->> 'company_name', '')) <> ''
           GROUP BY fc.company_id, NULLIF(BTRIM(COALESCE(company.name, fc.metadata ->> 'company_name', '')), '')
           ORDER BY cnt DESC
           LIMIT 10
         ) company_counts
       ),
       top_cities AS (
         SELECT
           json_agg(
             json_build_object(
               'city', city_counts.city,
               'contact_count', city_counts.cnt
             ) ORDER BY city_counts.cnt DESC
           ) AS top_cities
         FROM (
           SELECT fc.city, COUNT(*)::int AS cnt
           FROM file_contacts fc
           WHERE fc.import_file_id = $1
             AND fc.deleted_at IS NULL
             AND fc.city IS NOT NULL
             AND fc.city != ''
           GROUP BY fc.city
           ORDER BY cnt DESC
           LIMIT 10
         ) city_counts
       ),
       top_states AS (
         SELECT
           json_agg(
             json_build_object(
               'state', state_counts.state,
               'contact_count', state_counts.cnt
             ) ORDER BY state_counts.cnt DESC
           ) AS top_states
         FROM (
           SELECT fc.state, COUNT(*)::int AS cnt
           FROM file_contacts fc
           WHERE fc.import_file_id = $1
             AND fc.deleted_at IS NULL
             AND fc.state IS NOT NULL
             AND fc.state != ''
           GROUP BY fc.state
           ORDER BY cnt DESC
           LIMIT 10
         ) state_counts
       )
       SELECT
         cs.*,
         ls.*,
         cms.*,
         COALESCE(tc.top_companies, '[]'::json) AS top_companies,
         COALESCE(tci.top_cities, '[]'::json) AS top_cities,
         COALESCE(ts.top_states, '[]'::json) AS top_states
       FROM contact_stats cs
       CROSS JOIN lead_stats ls
       CROSS JOIN company_stats cms
       CROSS JOIN top_companies tc
       CROSS JOIN top_cities tci
       CROSS JOIN top_states ts`,
      [importFileId],
    );

    return result.rows[0] ?? null;
  };

  const areArraysEqual = (arr1?: any[], arr2?: any[]) => {
    if (!arr1 && !arr2) return true;
    if (!arr1 || !arr2) return false;
    if (arr1.length !== arr2.length) return false;
    return arr1.every((val, index) => val === arr2[index]);
  };

  const detectChanges = (original: any, updates: any) => {
    const changedFields: string[] = [];
    const trackableFields = [
      "name",
      "notes",
      "company_id",
      "email",
      "phone_no",
      "designation",
      "city",
      "state",
      "pin",
      "metadata",
      "status",
    ];

    trackableFields.forEach((field) => {
      if (updates[field] === undefined) return;

      if (field === "email" || field === "phone_no") {
        if (!areArraysEqual(updates[field], original[field])) {
          changedFields.push(field);
        }
      } else if (field === "metadata") {
        if (JSON.stringify(updates[field]) !== JSON.stringify(original[field] ?? {})) {
          changedFields.push(field);
        }
      } else {
        if (updates[field] !== original[field]) {
          changedFields.push(field);
        }
      }
    });

    return {
      hasChanges: changedFields.length > 0,
      changedFields,
    };
  };

  const update = async (id: string, data: any, updatedBy: string) => {
    const fields: string[] = [];
    const values: unknown[] = [];
    let index = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${index}`);
      values.push(data.name);
      index++;
    }

    if (data.notes !== undefined) {
      fields.push(`notes = $${index}`);
      values.push(data.notes);
      index++;
    }

    if (data.company_id !== undefined) {
      fields.push(`company_id = $${index}`);
      values.push(data.company_id);
      index++;
    }

    if (data.email !== undefined) {
      fields.push(`email = $${index}`);
      values.push(data.email);
      index++;
    }

    if (data.phone_no !== undefined) {
      fields.push(`phone_no = $${index}`);
      values.push(data.phone_no);
      index++;
    }

    if (data.designation !== undefined) {
      fields.push(`designation = $${index}`);
      values.push(data.designation);
      index++;
    }

    if (data.city !== undefined) {
      fields.push(`city = $${index}`);
      values.push(data.city);
      index++;
    }

    if (data.state !== undefined) {
      fields.push(`state = $${index}`);
      values.push(data.state);
      index++;
    }

    if (data.pin !== undefined) {
      fields.push(`pin = $${index}`);
      values.push(data.pin);
      index++;
    }

    if (data.metadata !== undefined) {
      fields.push(`metadata = $${index}::jsonb`);
      values.push(JSON.stringify(data.metadata));
      index++;
    }

    if (data.status !== undefined) {
      fields.push(`status = $${index}`);
      values.push(data.status);
      index++;
    }

    if (fields.length === 0) {
      return await findById(id);
    }

    fields.push(`updated_by = $${index}`);
    values.push(updatedBy);
    index++;

    fields.push(`updated_at = CURRENT_TIMESTAMP`);

    values.push(id);

    const result = await Database.query(
      `UPDATE file_contacts
       SET ${fields.join(", ")}
       WHERE id::text = $${index}
         AND deleted_at IS NULL
       RETURNING id`,
      values,
    );

    if (!result.rows[0]) {
      return null;
    }

    return await findById(id);
  };

  const remove = async (id: string) => {
    const result = await Database.query(
      `DELETE FROM file_contacts
       WHERE id::text = $1
       RETURNING id`,
      [id],
    );

    return Boolean(result.rows[0]);
  };

  return {
    findById,
    createMany,
    listByImportFileId,
    getFieldSummaryByImportFileId,
    findByIds,
    syncStatus,
    getAnalyticsByImportFileId,
    detectChanges,
    update,
    delete: remove,
  };
};

export default makeFileContactModel;
