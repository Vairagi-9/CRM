const COMMENT_SELECT_COLUMNS = `
  c.id,
  c.entity_name,
  c.entity_id,
  c.comment AS content,
  c.audio,
  c.files,
  c.created_by,
  c.updated_by,
  c.created_at,
  c.updated_at,
  u.id AS author_id,
  u.full_name AS author_name,
  u.email AS author_email,
  u.avatar_url AS author_avatar_url
`;

const ALLOWED_SORT_COLUMNS = new Set(['created_at', 'updated_at']);

const makeCommentModel = ({ Database, uuidv7 }: any) => {
  const mapRow = (row: Record<string, any>) => row as any;

  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT ${COMMENT_SELECT_COLUMNS}
       FROM comments c
       LEFT JOIN users u ON u.id = c.created_by
       WHERE c.id = $1`,
      [id]
    );

    if (!result.rows[0]) return null;
    return mapRow(result.rows[0]);
  };

  const create = async (data: any) => {
    const id = data.id ?? uuidv7();
    const now = new Date();

    const result = await Database.query(
      `INSERT INTO comments (
        id, entity_name, entity_id, comment, audio, files, created_by, created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id`,
      [
        id,
        data.entity_name,
        data.entity_id,
        data.comment ?? null,
        data.audio ?? null,
        Array.isArray(data.files) ? data.files : null,
        data.created_by,
        now,
      ]
    );

    if (!result.rows[0]) return null;
    return findById(result.rows[0].id);
  };

  const findAllByEntity = async (entityName: string, entityId: string, options: any = {}) => {
    const page = Math.max(1, Number(options.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
    const offset = (page - 1) * limit;
    const requestedSortBy = typeof options.sortBy === 'string' ? options.sortBy : 'created_at';
    const sortBy = ALLOWED_SORT_COLUMNS.has(requestedSortBy) ? requestedSortBy : 'created_at';
    const sortOrder = options.sortOrder === 'desc' ? 'desc' : 'asc';

    const totalResult = await Database.query(
      `SELECT COUNT(*)::int AS total
       FROM comments c
       WHERE c.entity_name = $1
         AND c.entity_id = $2`,
      [entityName, entityId]
    );

    const result = await Database.query(
      `SELECT ${COMMENT_SELECT_COLUMNS}
       FROM comments c
       LEFT JOIN users u ON u.id = c.created_by
       WHERE c.entity_name = $1
         AND c.entity_id = $2
       ORDER BY c.${sortBy} ${sortOrder}
       LIMIT $3
       OFFSET $4`,
      [entityName, entityId, limit, offset]
    );

    return {
      data: result.rows.map(mapRow),
      total: totalResult.rows[0]?.total ?? 0,
    };
  };

  const update = async (id: string, data: any) => {
    const now = new Date();
    const fields: string[] = [];
    const values: any[] = [id];
    let index = 2;

    if (Object.prototype.hasOwnProperty.call(data, 'comment')) {
      fields.push(`comment = $${index++}`);
      values.push(data.comment ?? null);
    }

    if (Object.prototype.hasOwnProperty.call(data, 'audio')) {
      fields.push(`audio = $${index++}`);
      values.push(data.audio ?? null);
    }

    if (Object.prototype.hasOwnProperty.call(data, 'files')) {
      fields.push(`files = $${index++}`);
      values.push(Array.isArray(data.files) ? data.files : null);
    }

    fields.push(`updated_by = $${index++}`);
    values.push(data.updated_by ?? null);

    fields.push(`updated_at = $${index++}`);
    values.push(now);

    if (!fields.length) return findById(id);

    const result = await Database.query(
      `UPDATE comments
       SET ${fields.join(', ')}
       WHERE id = $1
       RETURNING id`,
      values
    );

    if (!result.rows[0]) return null;
    return findById(result.rows[0].id);
  };

  return {
    findById,
    create,
    findAllByEntity,
    update,
  };
};

export default makeCommentModel;
