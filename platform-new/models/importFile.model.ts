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

interface ImportFileModelDependencies {
  Database: DatabaseLike;
  uuidv7: () => string;
}

const makeImportFileModel = ({ Database, uuidv7 }: ImportFileModelDependencies) => {
  const create = async (
    data: { name: string; created_by: string; state?: string | null },
    transaction?: any,
  ) => {
    const id = uuidv7();
    const result = await Database.query(
      `INSERT INTO import_files (id, name, state, created_by, created_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       RETURNING id, name, state, created_by, created_at`,
      [id, data.name, data.state ?? null, data.created_by],
      transaction,
    );

    return result.rows[0] ?? null;
  };

  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT
         i.id,
         i.name,
         i.state,
         i.created_by,
         i.created_at,
         COALESCE(
           NULLIF(BTRIM(created_user.full_name), ''),
           NULLIF(BTRIM(CONCAT_WS(' ', created_user.first_name, created_user.last_name)), ''),
           created_user.email
         ) AS created_by_name,
         COUNT(DISTINCT fc.id)::int AS contact_count,
         COUNT(DISTINCT l.id)::int AS lead_count
       FROM import_files i
       LEFT JOIN users created_user ON created_user.id = i.created_by
       LEFT JOIN file_contacts fc
         ON fc.import_file_id = i.id
        AND fc.deleted_at IS NULL
       LEFT JOIN leads l
         ON l.contact_id = fc.id::text
        AND COALESCE(l.contact_type, 'file_contact') = 'file_contact'
       WHERE i.id = $1
       GROUP BY i.id, created_user.id`,
      [id],
    );

    return result.rows[0] ?? null;
  };

  const list = async (filters: {
    search?: string;
    created_by?: string;
    page: number;
    limit: number;
  }) => {
    const values: unknown[] = [];
    const conditions: string[] = [];

    if (filters.search) {
      values.push(`%${filters.search}%`);
      conditions.push(`i.name ILIKE $${values.length}`);
    }

    if (filters.created_by) {
      values.push(filters.created_by);
      conditions.push(`i.created_by = $${values.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (filters.page - 1) * filters.limit;

    const countResult = await Database.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM import_files i
       ${whereClause}`,
      values,
    );

    values.push(filters.limit, offset);

    const dataResult = await Database.query(
      `SELECT
         i.id,
         i.name,
         i.state,
         i.created_by,
         i.created_at,
         COALESCE(
           NULLIF(BTRIM(created_user.full_name), ''),
           NULLIF(BTRIM(CONCAT_WS(' ', created_user.first_name, created_user.last_name)), ''),
           created_user.email
         ) AS created_by_name,
         COUNT(DISTINCT fc.id)::int AS contact_count,
         COUNT(DISTINCT l.id)::int AS lead_count
       FROM import_files i
       LEFT JOIN users created_user ON created_user.id = i.created_by
       LEFT JOIN file_contacts fc
         ON fc.import_file_id = i.id
        AND fc.deleted_at IS NULL
       LEFT JOIN leads l
         ON l.contact_id = fc.id::text
        AND COALESCE(l.contact_type, 'file_contact') = 'file_contact'
       ${whereClause}
       GROUP BY i.id, created_user.id
       ORDER BY i.created_at DESC, i.id DESC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    );

    return {
      items: dataResult.rows,
      total: countResult.rows[0]?.total ?? 0,
    };
  };

  const getStateAnalytics = async (filters: {
    state?: string;
    created_by?: string;
    from?: string;
    to?: string;
  }) => {
    const values: unknown[] = [];
    const conditions: string[] = [];

    if (filters.created_by) {
      values.push(filters.created_by);
      conditions.push(`i.created_by = $${values.length}`);
    }

    if (filters.state) {
      values.push(filters.state);
      conditions.push(`LOWER(BTRIM(i.state)) = LOWER(BTRIM($${values.length}))`);
    }

    if (filters.from) {
      values.push(filters.from);
      conditions.push(`i.created_at >= $${values.length}::timestamptz`);
    }

    if (filters.to) {
      values.push(filters.to);
      conditions.push(`i.created_at <= $${values.length}::timestamptz`);
    }

    conditions.push(`i.state IS NOT NULL AND BTRIM(i.state) != ''`);

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await Database.query(
      `SELECT
         i.state,
         COUNT(DISTINCT i.id)::int AS file_count,
         COALESCE(array_agg(DISTINCT i.id), ARRAY[]::uuid[]) AS import_file_ids,
         MIN(i.created_at) AS upload_start_date,
         MAX(i.created_at) AS upload_end_date,

         COUNT(DISTINCT fc.id)::int AS total_contacts,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.status = 'new')::int AS status_new,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.status = 'tellicalling')::int AS status_tellicalling,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.status = 'follow_up')::int AS status_follow_up,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.status = 'opportunity')::int AS status_opportunity,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.status = 'converted')::int AS status_converted,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.status = 'sld')::int AS status_sld,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.status = 'technical_offer')::int AS status_technical_offer,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.status = 'approved')::int AS status_approved,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.status = 'po')::int AS status_po,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.status = 'cancelled')::int AS status_cancelled,

         COUNT(DISTINCT fc.id) FILTER (WHERE array_length(fc.email, 1) > 0)::int AS contacts_with_email,
         COUNT(DISTINCT fc.id) FILTER (WHERE array_length(fc.phone_no, 1) > 0)::int AS contacts_with_phone,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.company_id IS NOT NULL)::int AS contacts_with_company,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.designation IS NOT NULL AND fc.designation != '')::int AS contacts_with_designation,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.city IS NOT NULL AND fc.city != '')::int AS contacts_with_city,
         COUNT(DISTINCT fc.id) FILTER (WHERE fc.state IS NOT NULL AND fc.state != '')::int AS contacts_with_state,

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
       FROM import_files i
       LEFT JOIN file_contacts fc
         ON fc.import_file_id = i.id
        AND fc.deleted_at IS NULL
       LEFT JOIN leads l
         ON l.contact_id = fc.id::text
        AND COALESCE(l.contact_type, 'file_contact') = 'file_contact'
       ${whereClause}
       GROUP BY i.state
       ORDER BY file_count DESC, i.state ASC NULLS LAST`,
      values,
    );

    return result.rows;
  };

  const hardDeleteImportFile = async (importFileId: string) => {
    try {
      await Database.query("BEGIN");

      try {
        // Check if any file contacts from this import file are linked to leads
        const linkedContactsCheck = await Database.query<{ linked_contact_count: number }>(
          `SELECT COUNT(DISTINCT fc.id)::int AS linked_contact_count
           FROM file_contacts fc
           INNER JOIN leads l
             ON l.contact_id = fc.id::text
            AND COALESCE(l.contact_type, 'file_contact') = 'file_contact'
           WHERE fc.import_file_id = $1
             AND fc.deleted_at IS NULL`,
          [importFileId],
        );

        const linkedContactCount = linkedContactsCheck.rows[0]?.linked_contact_count ?? 0;

        if (linkedContactCount > 0) {
          await Database.query("ROLLBACK");
          return {
            success: false,
            error: `Cannot delete import file. ${linkedContactCount} contact(s) from this file are linked to leads`,
            linkedLeadsCount: linkedContactCount,
            linkedFileContactCount: linkedContactCount,
          };
        }

        // Hard delete all file contacts (permanent delete)
        const fileContactsResult = await Database.query(
          `DELETE FROM file_contacts
           WHERE import_file_id = $1`,
          [importFileId],
        );

        // Hard delete the import file (permanent delete)
        const importFileResult = await Database.query(
          `DELETE FROM import_files
           WHERE id = $1`,
          [importFileId],
        );

        if (importFileResult.rowCount === 0) {
          await Database.query("ROLLBACK");
          return {
            success: false,
            error: "Import file not found",
          };
        }

        await Database.query("COMMIT");

        return {
          success: true,
          deletedFileContacts: fileContactsResult.rowCount ?? 0,
          deletedImportFile: importFileResult.rowCount ?? 0,
        };
      } catch (innerError) {
        await Database.query("ROLLBACK");
        throw innerError;
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to delete import file",
      };
    }
  };

  return {
    create,
    findById,
    list,
    getStateAnalytics,
    hardDeleteImportFile,
  };
};

export default makeImportFileModel;
