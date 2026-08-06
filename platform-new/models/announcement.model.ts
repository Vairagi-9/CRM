const ANNOUNCEMENT_SELECT_COLUMNS = `
  a.id,
  a.title,
  a.content,
  a.visibility_type,
  a.audience,
  a.files,
  a.priority,
  a.starts_at,
  a.expires_at,
  a.is_active,
  a.created_by,
  a.updated_by,
  a.created_at,
  a.updated_at,
  creator.id AS creator_id,
  creator.full_name AS creator_name,
  creator.email AS creator_email,
  updater.id AS updater_id,
  updater.full_name AS updater_name,
  updater.email AS updater_email
`;

const ALLOWED_SORT_COLUMNS = new Set(['created_at', 'updated_at', 'starts_at', 'expires_at']);

const makeAnnouncementModel = ({ Database, uuidv7 }: any) => {
  const mapRow = (row: Record<string, any>) => row as any;

  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT ${ANNOUNCEMENT_SELECT_COLUMNS}
       FROM announcements a
       LEFT JOIN users creator ON creator.id = a.created_by
       LEFT JOIN users updater ON updater.id = a.updated_by
       WHERE a.id = $1
         AND a.deleted_at IS NULL`,
      [id],
    );

    if (!result.rows[0]) return null;
    return mapRow(result.rows[0]);
  };

  const create = async (data: any) => {
    const id = uuidv7();

    const result = await Database.query(
      `INSERT INTO announcements (
        id,
        title,
        content,
        visibility_type,
        audience,
        files,
        priority,
        starts_at,
        expires_at,
        is_active,
        created_by,
        updated_by,
        created_at,
        updated_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
      RETURNING id`,
      [
        id,
        data.title,
        data.content,
        data.visibility_type,
        data.audience,
        data.files,
        data.priority,
        data.starts_at,
        data.expires_at,
        data.is_active,
        data.created_by,
        data.updated_by ?? null,
      ],
    );

    if (!result.rows[0]) return null;
    return findById(result.rows[0].id);
  };

  const update = async (id: string, data: any, updatedBy: string) => {
    const fields: string[] = [];
    const values: any[] = [id];
    let index = 2;

    const updatableFields = [
      'title',
      'content',
      'visibility_type',
      'audience',
      'files',
      'priority',
      'starts_at',
      'expires_at',
    ];

    updatableFields.forEach((field) => {
      if (!Object.prototype.hasOwnProperty.call(data, field)) {
        return;
      }

      fields.push(`${field} = $${index++}`);
      if (field === 'audience') {
        values.push(data[field] ?? {});
        return;
      }
      values.push(data[field] ?? null);
    });

    fields.push(`updated_by = $${index++}`);
    values.push(updatedBy);

    fields.push(`updated_at = CURRENT_TIMESTAMP`);

    const result = await Database.query(
      `UPDATE announcements
       SET ${fields.join(', ')}
       WHERE id = $1
         AND deleted_at IS NULL
       RETURNING id`,
      values,
    );

    if (!result.rows[0]) return null;
    return findById(result.rows[0].id);
  };

  const detectChanges = (original: any, updates: any) => {
    const changedFields: string[] = [];
    const trackableFields = [
      'title',
      'content',
      'visibility_type',
      'audience',
      'files',
      'priority',
      'starts_at',
      'expires_at',
    ];

    const normalizeValue = (field: string, value: any) => {
      if (field === 'audience') {
        return JSON.stringify({
          match_type: value?.match_type || 'all',
          roles: Array.isArray(value?.roles) ? value.roles : [],
          departments: Array.isArray(value?.departments) ? value.departments : [],
          user_ids: Array.isArray(value?.user_ids) ? value.user_ids : [],
        });
      }

      if (field === 'files') {
        return JSON.stringify(Array.isArray(value) ? value : []);
      }

      if (field === 'starts_at' || field === 'expires_at') {
        return value ? new Date(value).toISOString() : null;
      }

      return value ?? null;
    };

    trackableFields.forEach((field) => {
      if (!Object.prototype.hasOwnProperty.call(updates, field)) {
        return;
      }

      if (normalizeValue(field, updates[field]) !== normalizeValue(field, original[field])) {
        changedFields.push(field);
      }
    });

    return {
      hasChanges: changedFields.length > 0,
      changedFields,
    };
  };

  const findAll = async (filters: any = {}) => {
    const conditions: string[] = [
      'a.deleted_at IS NULL',
      'a.is_active = true',
      '(a.starts_at IS NULL OR a.starts_at <= CURRENT_TIMESTAMP)',
      '(a.expires_at IS NULL OR a.expires_at >= CURRENT_TIMESTAMP)',
    ];
    const values: any[] = [];
    let paramIndex = 1;

    if (filters.search) {
      conditions.push(`(
        a.title ILIKE $${paramIndex}
        OR a.content ILIKE $${paramIndex}
      )`);
      values.push(`%${filters.search}%`);
      paramIndex++;
    }

    if (filters.priority) {
      conditions.push(`a.priority = $${paramIndex}`);
      values.push(filters.priority);
      paramIndex++;
    }

    const requestedSortBy = typeof filters.sortBy === 'string' ? filters.sortBy : 'created_at';
    const sortBy = ALLOWED_SORT_COLUMNS.has(requestedSortBy) ? requestedSortBy : 'created_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'ASC' : 'DESC';

    const result = await Database.query(
      `SELECT ${ANNOUNCEMENT_SELECT_COLUMNS}
       FROM announcements a
       LEFT JOIN users creator ON creator.id = a.created_by
       LEFT JOIN users updater ON updater.id = a.updated_by
       WHERE ${conditions.join(' AND ')}
       ORDER BY a.${sortBy} ${sortOrder}, a.created_at DESC`,
      values,
    );

    return result.rows.map(mapRow);
  };

  const findVisibleForUser = async (
    filters: any = {},
    viewer: { id: string; roleName?: string; role?: string; department?: string },
  ) => {
    const conditions: string[] = [
      'a.deleted_at IS NULL',
      'a.is_active = true',
      '(a.starts_at IS NULL OR a.starts_at <= CURRENT_TIMESTAMP)',
      '(a.expires_at IS NULL OR a.expires_at >= CURRENT_TIMESTAMP)',
    ];
    const values: any[] = [];
    let paramIndex = 1;

    if (filters.search) {
      conditions.push(`(
        a.title ILIKE $${paramIndex}
        OR a.content ILIKE $${paramIndex}
      )`);
      values.push(`%${filters.search}%`);
      paramIndex++;
    }

    if (filters.priority) {
      conditions.push(`a.priority = $${paramIndex}`);
      values.push(filters.priority);
      paramIndex++;
    }

    const viewerRole = String(viewer?.roleName || viewer?.role || '').trim().toLowerCase();
    const viewerDepartment = String(viewer?.department || '').trim().toLowerCase();
    const viewerId = String(viewer?.id || '').trim();

    conditions.push(`(
      a.visibility_type = $${paramIndex}
      OR (
        a.visibility_type = $${paramIndex + 1}
        AND (
          COALESCE(jsonb_array_length(a.audience->'roles'), 0) = 0
          OR EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(a.audience->'roles') AS role_value(value)
            WHERE LOWER(role_value.value) = $${paramIndex + 2}
          )
        )
        AND (
          COALESCE(jsonb_array_length(a.audience->'departments'), 0) = 0
          OR EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(a.audience->'departments') AS department_value(value)
            WHERE LOWER(department_value.value) = $${paramIndex + 3}
          )
        )
        AND (
          COALESCE(jsonb_array_length(a.audience->'user_ids'), 0) = 0
          OR EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(a.audience->'user_ids') AS user_value(value)
            WHERE user_value.value = $${paramIndex + 4}
          )
        )
      )
    )`);
    values.push('all', 'targeted', viewerRole, viewerDepartment, viewerId);
    paramIndex += 5;

    const requestedSortBy = typeof filters.sortBy === 'string' ? filters.sortBy : 'created_at';
    const sortBy = ALLOWED_SORT_COLUMNS.has(requestedSortBy) ? requestedSortBy : 'created_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));
    const offset = (page - 1) * limit;
    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const [result, countResult] = await Promise.all([
      Database.query(
        `SELECT ${ANNOUNCEMENT_SELECT_COLUMNS}
         FROM announcements a
         LEFT JOIN users creator ON creator.id = a.created_by
         LEFT JOIN users updater ON updater.id = a.updated_by
         ${whereClause}
         ORDER BY a.${sortBy} ${sortOrder}, a.created_at ${sortOrder}
         LIMIT $${paramIndex}
         OFFSET $${paramIndex + 1}`,
        [...values, limit, offset],
      ),
      Database.query(
        `SELECT COUNT(*)::int AS total
         FROM announcements a
         ${whereClause}`,
        values,
      ),
    ]);

    return {
      announcements: result.rows.map(mapRow),
      total: Number(countResult.rows[0]?.total ?? 0),
    };
  };

  return {
    create,
    detectChanges,
    findAll,
    findVisibleForUser,
    findById,
    update,
  };
};

export default makeAnnouncementModel;
