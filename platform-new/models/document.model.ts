const DOCUMENT_BASE_COLUMNS = `
  id, file_name, file_type, file_size, file_path,
  uploaded_by, uploaded_at, project_id, company_id, order_id, ticket_id, activities_id, task_id, is_deleted
`;

const DOCUMENT_BASE_COLUMNS_WITH_ALIAS = `
  d.id, d.file_name, d.file_type, d.file_size, d.file_path,
  d.uploaded_by, d.uploaded_at, d.project_id, d.company_id, d.order_id, d.ticket_id, d.activities_id, d.task_id, d.is_deleted
`;

const DOCUMENT_SORT_COLUMNS: Record<string, string> = {
  uploaded_at: 'd.uploaded_at',
  file_name: 'd.file_name',
  file_type: 'd.file_type',
  file_size: 'd.file_size',
};

const makeDocumentModel = ({ Database, uuidv7 }: any) => {
  const normalizeBooleanFilter = (value: unknown): boolean | undefined => {
    if (typeof value === 'boolean') return value;
    if (typeof value !== 'string') return undefined;

    const normalizedValue = value.trim().toLowerCase();
    if (normalizedValue === 'true') return true;
    if (normalizedValue === 'false') return false;
    return undefined;
  };

  const normalizeDateFilter = (value: unknown, options?: { endOfDay?: boolean }) => {
    if (!value) return undefined;
    if (value instanceof Date) return value;
    if (typeof value !== 'string') return value;

    const trimmed = value.trim();
    if (!trimmed) return undefined;

    // If date-only, expand to start/end of day in UTC for inclusive filtering.
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      if (options?.endOfDay) {
        return new Date(`${trimmed}T23:59:59.999Z`);
      }
      return new Date(`${trimmed}T00:00:00.000Z`);
    }

    return new Date(trimmed);
  };

  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT ${DOCUMENT_BASE_COLUMNS}
       FROM documents
       WHERE id = $1`,
      [id]
    );

    if (!result.rows[0]) return null;
    return result.rows[0];
  };

  const create = async (data: any, transaction?: any) => {
    const id = uuidv7();
    const result = await Database.query(
      `INSERT INTO documents (
        id, file_name, file_type, file_size, file_path,
        uploaded_by, uploaded_at, project_id, company_id, order_id, ticket_id, activities_id, task_id, is_deleted
      )
      VALUES ($1,$2,$3,$4,$5,$6,CURRENT_TIMESTAMP,$7,$8,$9,$10,$11,$12,$13)
      RETURNING ${DOCUMENT_BASE_COLUMNS}`,
      [
        id,
        data.file_name,
        data.file_type ?? null,
        data.file_size ?? null,
        data.file_path,
        data.uploaded_by ?? null,
        data.project_id ?? null,
        data.company_id ?? null,
        data.order_id ?? null,
        data.ticket_id ?? null,
        data.activities_id ?? null,
        data.task_id ?? null,
        data.is_deleted ?? false,
      ],
      transaction
    );

    if (!result.rows[0]) return null;
    return result.rows[0];
  };

  const list = async (filters: Record<string, any> = {}) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;
    const page = Math.max(Number(filters.page ?? 1), 1);
    const limit = Math.min(Math.max(Number(filters.limit ?? 50), 1), 100);
    const offset = (page - 1) * limit;
    const search = typeof filters.search === 'string' ? filters.search.trim() : '';
    const filePath = typeof filters.file_path === 'string' ? filters.file_path.trim() : '';
    const filePaths = Array.isArray(filters.file_paths)
      ? filters.file_paths
      : typeof filters.file_paths === 'string'
      ? filters.file_paths.split(',').filter(Boolean)
      : [];
    const isDeleted = normalizeBooleanFilter(filters.is_deleted);
    const includeDeleted = normalizeBooleanFilter(filters.include_deleted);
    const excludeSystemFiles = normalizeBooleanFilter(filters.exclude_system_files) === true;

    if (filters.uploaded_by) {
      conditions.push(`(
        d.uploaded_by::text ILIKE $${i}
        OR u.full_name ILIKE $${i}
        OR u.first_name ILIKE $${i}
        OR u.last_name ILIKE $${i}
        OR u.email ILIKE $${i}
      )`);
      values.push(`%${filters.uploaded_by}%`);
      i++;
    }
    if (filters.project_id) {
      conditions.push(`d.project_id = $${i}`);
      values.push(filters.project_id);
      i++;
    }
    if (filters.company_id) {
      conditions.push(`d.company_id = $${i}`);
      values.push(filters.company_id);
      i++;
    }
    if (filters.order_id) {
      conditions.push(`d.order_id = $${i}`);
      values.push(filters.order_id);
      i++;
    }
    if (filters.ticket_id) {
      conditions.push(`d.ticket_id = $${i}`);
      values.push(filters.ticket_id);
      i++;
    }
    if (filters.activities_id) {
      conditions.push(`d.activities_id = $${i}`);
      values.push(filters.activities_id);
      i++;
    }
    if (filters.task_id) {
      conditions.push(`d.task_id = $${i}`);
      values.push(filters.task_id);
      i++;
    }
    if (filePaths.length > 0) {
      conditions.push(`d.file_path = ANY($${i}::text[])`);
      values.push(filePaths);
      i++;
    } else if (filePath) {
      conditions.push(`d.file_path = $${i}`);
      values.push(filePath);
      i++;
    }
    if (filters.uploaded_from) {
      conditions.push(`d.uploaded_at >= $${i}`);
      values.push(normalizeDateFilter(filters.uploaded_from));
      i++;
    }
    if (filters.uploaded_to) {
      conditions.push(`d.uploaded_at <= $${i}`);
      values.push(normalizeDateFilter(filters.uploaded_to, { endOfDay: true }));
      i++;
    }
    if (search) {
      conditions.push(`(
        d.file_name ILIKE $${i}
        OR COALESCE(d.file_type, '') ILIKE $${i}
        OR LOWER(split_part(d.file_type, ';', 1)) ILIKE $${i}
        OR LOWER(split_part(split_part(d.file_type, '/', 2), ';', 1)) ILIKE $${i}
        OR d.file_path ILIKE $${i}
      )`);
      values.push(`%${search}%`);
      i++;
    }

    // Hide internal/system-uploaded files from the global Documents module.
    // These are still stored in the same `documents` table and are needed elsewhere
    // (e.g., avatars, comment attachments, comment audio, project-scoped files).
    if (excludeSystemFiles) {
      conditions.push(`COALESCE(d.file_path, '') NOT LIKE 'avatars/%'`);
      conditions.push(`COALESCE(d.file_path, '') NOT LIKE 'documents/comments/%'`);
      conditions.push(`COALESCE(d.file_path, '') NOT LIKE 'documents/audio/%'`);
      conditions.push(`COALESCE(d.file_path, '') NOT LIKE 'documents/tasks/%'`);
      conditions.push(`COALESCE(d.file_path, '') NOT LIKE 'documents/projects/%'`);
      conditions.push(`COALESCE(d.file_path, '') NOT LIKE 'documents/follow-ups/%'`);
    }

    if (typeof isDeleted === 'boolean') {
      conditions.push(`d.is_deleted = $${i}`);
      values.push(isDeleted);
      i++;
    } else if (includeDeleted !== true) {
      conditions.push(`d.is_deleted = false`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const requestedSortBy = typeof filters.sortBy === 'string' ? filters.sortBy : undefined;
    const sortBy = requestedSortBy && DOCUMENT_SORT_COLUMNS[requestedSortBy]
      ? DOCUMENT_SORT_COLUMNS[requestedSortBy]
      : 'uploaded_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';
    const [result, countResult] = await Promise.all([
      Database.query(
        `SELECT ${DOCUMENT_BASE_COLUMNS_WITH_ALIAS}
         FROM documents d
         LEFT JOIN users u ON d.uploaded_by = u.id
         ${where}
         ORDER BY ${sortBy} ${sortOrder}
         LIMIT $${values.length + 1}
         OFFSET $${values.length + 2}`,
        [...values, limit, offset]
      ),
      Database.query(
        `SELECT COUNT(*)::int AS total
         FROM documents d
         LEFT JOIN users u ON d.uploaded_by = u.id
         ${where}`,
        values
      ),
    ]);

    return {
      documents: result.rows,
      total: Number(countResult.rows[0]?.total ?? 0),
    };
  };

  const findByTicketIdAndPath = async (ticketId: string, filePath: string) => {
    const result = await Database.query(
      `SELECT ${DOCUMENT_BASE_COLUMNS}
       FROM documents
       WHERE ticket_id = $1
         AND file_path = $2
         AND is_deleted = false
       ORDER BY uploaded_at DESC
       LIMIT 1`,
      [ticketId, filePath]
    );

    if (!result.rows[0]) return null;
    return result.rows[0];
  };

  const findByPaths = async (filePaths: string[]) => {
    if (!Array.isArray(filePaths) || filePaths.length === 0) {
      return [];
    }

    const result = await Database.query(
      `SELECT ${DOCUMENT_BASE_COLUMNS}
       FROM documents
       WHERE file_path = ANY($1::text[])
         AND is_deleted = false`,
      [filePaths],
    );

    return result.rows;
  };


  const markDeleted = async (id: string, transaction?: any) => {
    const result = await Database.query(
      `UPDATE documents
       SET is_deleted = true
       WHERE id = $1
       RETURNING ${DOCUMENT_BASE_COLUMNS}`,
      [id],
      transaction
    );

    if (!result.rows[0]) return null;
    return result.rows[0];
  };

  return {
    findById,
    findByPaths,
    create,
    list,
    findByTicketIdAndPath,
    markDeleted,
  };
};

export default makeDocumentModel;
