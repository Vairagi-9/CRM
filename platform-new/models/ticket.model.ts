const ALLOWED_SORT_COLUMNS = new Set([
  'created_at', 'updated_at', 'due_date', 'title', 'status', 'priority', 'department',
]);

const TICKET_STATUSES = ['open', 'in_progress', 'on_hold', 'resolved', 'closed'] as const;

const TICKET_BASE_COLUMNS = `
  id, ticket_number, title, description, name , phone_number , email , status, priority, department,
  created_by, updated_by, assigned_to, project_id, due_date, attachments,
  status_history, feedback, created_at, updated_at, resolved_at, closed_at , ticket_id
`;

const TICKET_SELECT_COLUMNS = `
  t.id, t.ticket_number, t.title, t.description, t.email, t.name, t.phone_number, t.status, t.priority, t.department,
  t.created_by, t.updated_by, t.assigned_to, t.project_id, t.due_date, t.attachments,
  t.status_history, t.feedback, t.created_at, t.updated_at, t.resolved_at, t.closed_at, t.ticket_id,
  u.email AS assignee_email,
  u.full_name AS assignee_name,
  creator.full_name AS created_by_name,
  updater.full_name AS updated_by_name,
  updater.email AS updated_by_email,
  p.name AS project_name
`;

const TICKET_LIST_SELECT_COLUMNS = `
  t.id, t.ticket_number, t.title, t.description, t.email, t.name, t.phone_number, t.status, t.priority, t.department,
  t.created_by, t.updated_by, t.assigned_to, t.project_id, t.due_date, t.attachments,
  t.feedback, t.created_at, t.updated_at, t.resolved_at, t.closed_at, t.ticket_id,
  u.email AS assignee_email,
  u.full_name AS assignee_name,
  creator.full_name AS created_by_name,
  updater.full_name AS updated_by_name,
  updater.email AS updated_by_email,
  p.name AS project_name
`;

const TICKET_JOINS = `
  LEFT JOIN users u ON t.assigned_to = u.id
  LEFT JOIN users creator ON t.created_by = creator.id
  LEFT JOIN users updater ON t.updated_by = updater.id
  LEFT JOIN projects p ON t.project_id = p.id
`;

const UPDATABLE_FIELDS: Record<string, string> = {
  title: 'title',
  description: 'description',
  name: 'name',
  email: 'email',
  phone_number: 'phone_number',
  status: 'status',
  priority: 'priority',
  department: 'department',
  updated_by: 'updated_by',
  assigned_to: 'assigned_to',
  project_id: 'project_id',
  due_date: 'due_date',
  attachments: 'attachments',
  status_history: 'status_history',
  resolved_at: 'resolved_at',
  closed_at: 'closed_at',
  feedback: 'feedback',
};

const CACHE_TTL = 150;

const parseBooleanFilter = (value: unknown): boolean | undefined => {
  if (typeof value === 'boolean') return value;
  if (value === undefined || value === null) return undefined;

  const normalized = String(value).trim().toLowerCase();
  if (!normalized) return undefined;
  if (['true', '1', 'yes'].includes(normalized)) return true;
  if (['false', '0', 'no'].includes(normalized)) return false;

  return undefined;
};

const isUuidLike = (value: unknown) => {
  if (typeof value !== 'string') return false;
  const normalized = value.trim();
  if (!normalized) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalized);
};

const makeTicketModel = ({ Database, uuidv7, cacheGet, cacheSet, cacheDel }: any) => {
  const mapRow = (row: Record<string, unknown>, _includeStatusHistory = true) => row as any;
  const createEmptyStatusCounts = () =>
    Object.fromEntries(TICKET_STATUSES.map((status) => [status, 0])) as Record<string, number>;

  const findById = async (id: string) => {
    const cacheKey = `ticket:${id}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;

    const result = await Database.query(
      `SELECT ${TICKET_SELECT_COLUMNS}
       FROM tickets t
       ${TICKET_JOINS}
       WHERE t.id = $1`,
      [id]
    );

    if (!result.rows[0]) return null;

    const ticket = mapRow(result.rows[0]);
    await cacheSet(cacheKey, ticket, CACHE_TTL);
    return ticket;
  };

  const findOne = async (options: { where?: Record<string, unknown> } = {}) => {
    if (!options?.where) return null;

    if (options.where.ticket_id) {
      const result = await Database.query(
        `SELECT ${TICKET_SELECT_COLUMNS}
         FROM tickets t
         ${TICKET_JOINS}
         WHERE t.ticket_id = $1
         LIMIT 1`,
        [String(options.where.ticket_id)]
      );

      if (!result.rows[0]) return null;
      return mapRow(result.rows[0]);
    }

    if (options.where.id) {
      return findById(String(options.where.id));
    }

    return null;
  };

  const updateOne = async ({
    where,
    data,
  }: {
    where: Record<string, unknown>;
    data: Record<string, any>;
  }) => {
    if (!where?.ticket_id) return 0;

    const columns: string[] = [];
    const values: any[] = [];
    let idx = 1;

    const ALLOWED_UPDATE_ONE_FIELDS: Record<string, string> = {
      ...UPDATABLE_FIELDS,
      title: 'title',
      description: 'description',
      name: 'name',
      email: 'email',
      phone_number: 'phone_number',
      status_history: 'status_history',
      ticket_id: 'ticket_id',
      created_by: 'created_by',
    };

    for (const key of Object.keys(data)) {
      if (data[key] === undefined) continue;
      const column = ALLOWED_UPDATE_ONE_FIELDS[key];
      if (!column) continue;
      columns.push(`${column} = $${idx}`);
      values.push(data[key]);
      idx++;
    }

    if (!columns.length) {
      return 0;
    }

    columns.push(`updated_at = $${idx}`);
    values.push(new Date());
    idx++;

    values.push(String(where.ticket_id));

    const result = await Database.query(
      `UPDATE tickets
       SET ${columns.join(', ')}
       WHERE ticket_id = $${idx}
       RETURNING id`,
      values
    );

    if (!result.rows[0]) return 0;

    await cacheDel(`ticket:${result.rows[0].id as string}`);
    return result.rowCount;
  };

  const findByTicketNumber = async (ticketNumber: string) => {
    const result = await Database.query(
      `SELECT id FROM tickets WHERE ticket_number = $1 LIMIT 1`,
      [ticketNumber]
    );

    return result.rows[0] ?? null;
  };

  const generateTicketNumber = async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const timestamp = Date.now().toString().slice(-8);
      const random = Math.floor(Math.random() * 9000 + 1000);
      const candidate = `TKT-${timestamp}-${random}`;
      const existing = await findByTicketNumber(candidate);
      if (!existing) return candidate;
    }

    return `TKT-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  };

  const create = async (data: any) => {
    const now = new Date();
    const id = uuidv7();

    const result = await Database.query(
      `INSERT INTO tickets (
        id, title, description, name , email , phone_number , status, priority, department,
        created_by, assigned_to, project_id, due_date, attachments,
        status_history, feedback, created_at, updated_at , ticket_id
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,$16::jsonb,$17,$18,$19)
      RETURNING ${TICKET_BASE_COLUMNS}`,
      [
        id,
        data.title,
        data.description ?? null,
        data.name ,
        data.email,
        data.phone_number,
        data.status ?? 'open',
        data.priority ?? 'medium',
        data.department ?? 'other',
        data.created_by,
        data.assigned_to ?? null,
        data.project_id ?? null,
        data.due_date ?? null,
        data.attachments ?? [],
        JSON.stringify(data.status_history ?? []),
        data.feedback ? JSON.stringify(data.feedback) : null,
        now,
        now,
        data.ticket_id
      ]
    );

    if (!result.rows[0]) return null;

    return findById(result.rows[0].id);
  };

  const update = async (id: string, data: Record<string, any>) => {
    const fields: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    for (const key of Object.keys(UPDATABLE_FIELDS)) {
      if (data[key] !== undefined) {
        fields.push(`${UPDATABLE_FIELDS[key]} = $${i}`);
        values.push(data[key]);
        i++;
      }
    }

    if (!fields.length) return findById(id);

    fields.push(`updated_at = $${i}`);
    values.push(new Date(), id);

    const result = await Database.query(
      `UPDATE tickets
       SET ${fields.join(', ')}
       WHERE id = $${i + 1}
       RETURNING id`,
      values
    );

    if (!result.rows[0]) return null;

    await cacheDel(`ticket:${id}`);
    return findById(result.rows[0].id);
  };

  const appendStatusHistory = async (
    id: string,
    entry: {
      from_status: string | null;
      to_status: string;
      reason?: string | null;
      changed_by: string;
      changed_by_name?: string | null;
      changed_at: string;
    }
  ) => {
    const now = new Date();
    const result = await Database.query(
      `UPDATE tickets
       SET status_history = COALESCE(status_history, '[]'::jsonb) || $2::jsonb,
           updated_at = $3
       WHERE id = $1
       RETURNING id`,
      [id, JSON.stringify([entry]), now]
    );

    if (!result.rows[0]) return null;
    await cacheDel(`ticket:${id}`);
    return findById(id);
  };

  
  const getStatusHistory = async (id: string) => {
    const result = await Database.query(
      `SELECT status_history FROM tickets WHERE id = $1`,
      [id]
    );
    if (!result.rows[0]) return [];
    const history = result.rows[0].status_history;
    return Array.isArray(history) ? history : [];
  };

  const hardDelete = async (id: string) => {
    await Database.query('BEGIN');
    try {
      // Remove related comments before physical ticket deletion.
      await Database.query(
        `DELETE FROM comments
         WHERE entity_id = $1
           AND entity_name IN ('ticket', 'tickets')`,
        [id]
      );

      const result = await Database.query(
        `DELETE FROM tickets
         WHERE id = $1
         RETURNING id`,
        [id]
      );

      await Database.query('COMMIT');

      if (!result.rows[0]) return null;

      await cacheDel(`ticket:${id}`);
      return { id: result.rows[0].id as string };
    } catch (error) {
      await Database.query('ROLLBACK');
      throw error;
    }
  };

  const findAll = async (filters: Record<string, any> = {}) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (filters.for_user_id) {
      conditions.push(`(t.assigned_to = $${i} OR t.created_by = $${i})`);
      values.push(filters.for_user_id);
      i++;
    }

    if (filters.assigned_to) {
      const assignedTo = String(filters.assigned_to).trim();
      if (isUuidLike(assignedTo)) {
        conditions.push(`t.assigned_to = $${i}`);
        values.push(assignedTo);
      } else {
        conditions.push(`(
          COALESCE(u.full_name, '') ILIKE $${i}
          OR COALESCE(u.email, '') ILIKE $${i}
          OR t.assigned_to::text ILIKE $${i}
        )`);
        values.push(`%${assignedTo}%`);
      }
      i++;
    }

    if (filters.created_by) {
      const createdBy = String(filters.created_by).trim();
      if (isUuidLike(createdBy)) {
        conditions.push(`t.created_by = $${i}`);
        values.push(createdBy);
      } else {
        conditions.push(`(
          COALESCE(creator.full_name, '') ILIKE $${i}
          OR COALESCE(creator.email, '') ILIKE $${i}
          OR t.created_by::text ILIKE $${i}
        )`);
        values.push(`%${createdBy}%`);
      }
      i++;
    }

    if (filters.updated_by) {
      const updatedBy = String(filters.updated_by).trim();
      if (isUuidLike(updatedBy)) {
        conditions.push(`t.updated_by = $${i}`);
        values.push(updatedBy);
      } else {
        conditions.push(`(
          COALESCE(updater.full_name, '') ILIKE $${i}
          OR COALESCE(updater.email, '') ILIKE $${i}
          OR t.updated_by::text ILIKE $${i}
        )`);
        values.push(`%${updatedBy}%`);
      }
      i++;
    }

    if (filters.status) {
      conditions.push(`t.status = $${i}`);
      values.push(filters.status);
      i++;
    }

    if (filters.title) {
      conditions.push(`t.title ILIKE $${i}`);
      values.push(`%${filters.title}%`);
      i++;
    }

    if (filters.priority) {
      conditions.push(`t.priority = $${i}`);
      values.push(filters.priority);
      i++;
    }

    if (filters.department) {
      conditions.push(`t.department = $${i}`);
      values.push(filters.department);
      i++;
    }

    if (filters.project_id) {
      conditions.push(`t.project_id = $${i}`);
      values.push(filters.project_id);
      i++;
    }

    if (filters.project_name) {
      conditions.push(`COALESCE(p.name, '') ILIKE $${i}`);
      values.push(`%${filters.project_name}%`);
      i++;
    }

    if (filters.due_date) {
      conditions.push(`t.due_date = $${i}`);
      values.push(filters.due_date);
      i++;
    }

    const createdFrom = filters.created_from ?? filters.start_date ?? filters.startDate;
    const createdTo = filters.created_to ?? filters.end_date ?? filters.endDate;
    if (createdFrom) {
      conditions.push(`t.created_at >= $${i}`);
      values.push(createdFrom);
      i++;
    }
    if (createdTo) {
      conditions.push(`t.created_at <= $${i}`);
      values.push(createdTo);
      i++;
    }

    if (filters.updated_at) {
      conditions.push(`DATE(t.updated_at) = DATE($${i})`);
      values.push(filters.updated_at);
      i++;
    }
    if (filters.updated_from) {
      conditions.push(`t.updated_at >= $${i}`);
      values.push(filters.updated_from);
      i++;
    }
    if (filters.updated_to) {
      conditions.push(`t.updated_at <= $${i}`);
      values.push(filters.updated_to);
      i++;
    }

    if (filters.due_from) {
      conditions.push(`t.due_date >= $${i}`);
      values.push(filters.due_from);
      i++;
    }
    if (filters.due_to) {
      conditions.push(`t.due_date <= $${i}`);
      values.push(filters.due_to);
      i++;
    }

    const hasFeedbackFilter = parseBooleanFilter(filters.has_feedback);
    if (hasFeedbackFilter !== undefined) {
      if (hasFeedbackFilter) {
        conditions.push(`(
          t.feedback IS NOT NULL
          AND jsonb_typeof(t.feedback) = 'object'
          AND t.feedback ? 'rating'
          AND NULLIF(t.feedback ->> 'rating', '') IS NOT NULL
        )`);
      } else {
        conditions.push(`(
          t.feedback IS NULL
          OR jsonb_typeof(t.feedback) <> 'object'
          OR NOT (t.feedback ? 'rating')
          OR NULLIF(t.feedback ->> 'rating', '') IS NULL
        )`);
      }
    }

    if (filters.feedback_rating !== undefined && filters.feedback_rating !== null) {
      conditions.push(`(t.feedback ->> 'rating')::int = $${i}`);
      values.push(Number(filters.feedback_rating));
      i++;
    }

    const overdueFilter = parseBooleanFilter(filters.overdue);
    if (overdueFilter !== undefined) {
      if (overdueFilter) {
        conditions.push(`t.due_date IS NOT NULL`);
        conditions.push(`t.due_date < CURRENT_DATE`);
        conditions.push(`t.status NOT IN ('resolved', 'closed')`);
      } else {
        conditions.push(`(
          t.due_date IS NULL
          OR t.due_date >= CURRENT_DATE
          OR t.status IN ('resolved', 'closed')
        )`);
      }
    }

    const unassignedFilter = parseBooleanFilter(filters.unassigned);
    if (unassignedFilter !== undefined) {
      conditions.push(unassignedFilter ? `t.assigned_to IS NULL` : `t.assigned_to IS NOT NULL`);
    }

    if (filters.search) {
      conditions.push(`(
        t.title ILIKE $${i}
        OR COALESCE(t.description, '') ILIKE $${i}
        OR t.ticket_number ILIKE $${i}
        OR COALESCE(p.name, '') ILIKE $${i}
      )`);
      values.push(`%${filters.search}%`);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sortBy = ALLOWED_SORT_COLUMNS.has(filters.sortBy) ? filters.sortBy : 'created_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const limit = Math.min(Number(filters.limit ?? 10), 100);
    const page = Math.max(Number(filters.page ?? 1), 1);
    const offset = (page - 1) * limit;
    const limitParam = values.length + 1;
    const offsetParam = values.length + 2;

    const [countResult, statusCountResult, dataResult] = await Promise.all([
      Database.query(
        `SELECT COUNT(t.id)::int AS total
         FROM tickets t
         ${TICKET_JOINS}
         ${where}`,
        values
      ),
      Database.query(
        `SELECT t.status::text AS status, COUNT(t.id)::int AS total
         FROM tickets t
         ${TICKET_JOINS}
         ${where}
         GROUP BY t.status`,
        values
      ),
      Database.query(
        `SELECT ${TICKET_SELECT_COLUMNS}
         FROM tickets t
         ${TICKET_JOINS}
         ${where}
         ORDER BY t.${sortBy} ${sortOrder}
         LIMIT $${limitParam}
         OFFSET $${offsetParam}`,
        [...values, limit, offset]
      ),
    ]);

    const statusCounts = createEmptyStatusCounts();
    for (const row of statusCountResult.rows) {
      const status = String(row.status ?? '');
      if (!status) continue;
      statusCounts[status] = Number(row.total ?? 0);
    }

    return {
      tickets: dataResult.rows.map((row: Record<string, unknown>) => mapRow(row)),
      total: countResult.rows[0]?.total ?? 0,
      statusCounts,
    };
  };

  const findLeastBusyAssigneeByDepartment = async (department: string) => {
    const byDepartment = await Database.query(
      `SELECT
         u.id
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       WHERE u.is_active = true
         AND u.department = $1
         AND COALESCE(r.name, '') <> 'client'
       ORDER BY RANDOM()
       LIMIT 1`,
      [department]
    );

    if (byDepartment.rows[0]?.id) return byDepartment.rows[0].id as string;

    const fallback = await Database.query(
      `SELECT
         u.id
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       WHERE u.is_active = true
         AND COALESCE(r.name, '') <> 'client'
       ORDER BY RANDOM()
       LIMIT 1`
    );

    return fallback.rows[0]?.id ?? null;
  };

  return {
    create,
    findById,
    findOne,
    getStatusHistory,
    findByTicketNumber,
    generateTicketNumber,
    update,
    updateOne,
    appendStatusHistory,
    hardDelete,
    findAll,
    findLeastBusyAssigneeByDepartment,
  };
};

export default makeTicketModel;
