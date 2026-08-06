const ALLOWED_SORT_COLUMNS = new Set([
  'created_at', 'updated_at', 'due_date', 'title', 'status', 'priority',
]);

const TASK_BASE_COLUMNS = `
  id, title, description, status, priority, due_date,
  assigned_to, contact_ids, project_id, start_date, end_date,
  estimated_time, total_time, completed_in, change_in_stages, files,
  created_by, created_at, updated_at
`;

const TASK_SELECT_COLUMNS = `
  t.id, t.title, t.description, t.status, t.priority, t.due_date,
  t.assigned_to, t.contact_ids, t.project_id, t.start_date, t.end_date,
  t.estimated_time, t.total_time, t.completed_in, t.change_in_stages, t.files,
  t.created_by, t.created_at, t.updated_at,
  u.email AS assignee_email,
  u.full_name AS assignee_name,
  u.avatar_url AS assignee_avatar_url,
  cu.email AS creator_email,
  cu.full_name AS creator_name,
  p.name AS project_name
`;

const TASK_JOINS = `
  LEFT JOIN users u ON t.assigned_to = u.id
  LEFT JOIN users cu ON t.created_by = cu.id
  LEFT JOIN projects p ON t.project_id = p.id
`;

const UPDATABLE_FIELDS: Record<string, string> = {
  title: 'title',
  description: 'description',
  status: 'status',
  priority: 'priority',
  due_date: 'due_date',
  assigned_to: 'assigned_to',
  contact_ids: 'contact_ids',
  project_id: 'project_id',
  start_date: 'start_date',
  end_date: 'end_date',
  estimated_time: 'estimated_time',
  completed_in: 'completed_in',
  change_in_stages: 'change_in_stages',
  files: 'files',
};

const CACHE_TTL = 150;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const makeTaskModel = ({ Database, uuidv7, cacheGet, cacheSet, cacheDel, cacheDelByPattern }: any) => {
  const normalizeContactIds = (value: unknown) =>
    Array.isArray(value)
      ? Array.from(
          new Set(
            value
              .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
              .map((item) => item.trim())
          )
        )
      : [];

  const invalidateLinkedContactCaches = async (contactIds: string[]) => {
    if (!contactIds.length) return;

    await Promise.all(contactIds.map((contactId) => cacheDel(`contact:${contactId}`)));
    if (typeof cacheDelByPattern === 'function') {
      await cacheDelByPattern('contacts:list:*');
    }
  };

  const getDerivedCompletedIn = (row: Record<string, unknown>) => {
    if (row.status !== 'completed') return undefined;
    if (typeof row.completed_in === 'number' && row.completed_in >= 0) return row.completed_in as number;

    const history = Array.isArray(row.change_in_stages) ? row.change_in_stages as Array<Record<string, unknown>> : [];
    const completedAt = [...history]
      .reverse()
      .find((entry) => entry?.to === 'completed' && typeof entry?.changedAt === 'string')?.changedAt as string | undefined;
    const effectiveCompletedAt = completedAt ?? row.end_date ?? row.updated_at;

    let activeSeconds = 0;
    let activeSince: number | null = null;

    for (const entry of history) {
      if (typeof entry?.changedAt !== 'string') continue;

      const changedAtMs = new Date(entry.changedAt).getTime();
      if (Number.isNaN(changedAtMs)) continue;

      if (entry.to === 'inprogress') {
        activeSince = changedAtMs;
      }

      if (entry.from === 'inprogress' && activeSince != null) {
        activeSeconds += Math.max(0, Math.round((changedAtMs - activeSince) / 1000));
        activeSince = null;
      }
    }

    if (activeSince != null) {
      const endedAtMs = new Date(effectiveCompletedAt as string | Date).getTime();
      if (!Number.isNaN(endedAtMs)) {
        activeSeconds += Math.max(0, Math.round((endedAtMs - activeSince) / 1000));
      }
    }

    if (activeSeconds > 0) {
      return activeSeconds;
    }

    const firstTrackedAt =
      history.find((entry) => typeof entry?.changedAt === 'string')?.changedAt as string | undefined;
    const startSource = row.start_date ?? firstTrackedAt ?? row.created_at;
    const endSource = effectiveCompletedAt;
    const startedAt = new Date(startSource as string | Date).getTime();
    const endedAt = new Date(endSource as string | Date).getTime();

    if (Number.isNaN(startedAt) || Number.isNaN(endedAt)) {
      return undefined;
    }

    return Math.max(0, Math.round((endedAt - startedAt) / 1000));
  };

  const mapRow = (row: Record<string, unknown>) => row as any;

  const normalizePossibleUserId = (value: unknown) => {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    const normalized = trimmed.replace(/^<|>$/g, '');
    return UUID_PATTERN.test(normalized) ? normalized : null;
  };

  const enrichTaskHistoryNames = async (tasks: Array<Record<string, any>>) => {
    if (!tasks.length) return tasks;

    const changedByIds = Array.from(
      new Set(
        tasks
          .flatMap((task) => (Array.isArray(task.change_in_stages) ? task.change_in_stages : []))
          .map((entry: any) => normalizePossibleUserId(entry?.changedBy))
          .filter((value: string | null): value is string => Boolean(value))
      )
    );

    if (!changedByIds.length) return tasks;

    const result = await Database.query(
      `SELECT id, full_name, email
       FROM users
       WHERE id = ANY($1::uuid[])`,
      [changedByIds]
    );

    const userMap = new Map(
      result.rows.map((row: any) => [
        row.id as string,
        (row.full_name as string | null) || (row.email as string | null) || (row.id as string),
      ])
    );

    return tasks.map((task) => ({
      ...task,
      change_in_stages: (Array.isArray(task.change_in_stages) ? task.change_in_stages : []).map((entry: any) => ({
        ...entry,
        changedBy:
          typeof entry?.changedBy === 'string'
            ? (userMap.get(normalizePossibleUserId(entry.changedBy) ?? '') ?? entry.changedBy)
            : entry?.changedBy,
      })),
    }));
  };

  const findById = async (id: string) => {
    const cacheKey = `task:${id}`;
    const cached = await cacheGet(cacheKey);
    if (cached) {
      const [enrichedCachedTask] = await enrichTaskHistoryNames([cached]);
      await cacheSet(cacheKey, enrichedCachedTask, CACHE_TTL);
      return enrichedCachedTask;
    }

    const result = await Database.query(
      `SELECT ${TASK_SELECT_COLUMNS}
       FROM tasks t
       ${TASK_JOINS}
       WHERE t.id = $1`,
      [id]
    );

    if (!result.rows[0]) return null;

    const [task] = await enrichTaskHistoryNames([mapRow(result.rows[0])]);
    await cacheSet(cacheKey, task, CACHE_TTL);
    return task;
  };

  const create = async (data: any) => {
    const now = new Date();
    const id = uuidv7();
    const changeInStages =
      data.change_in_stages != null ? JSON.stringify(data.change_in_stages) : JSON.stringify([]);
    const files = Array.isArray(data.files) ? data.files : [];
    const contactIds = normalizeContactIds(data.contact_ids);

    const result = await Database.query(
      `INSERT INTO tasks (
        id, title, description, status, priority, due_date,
        assigned_to, contact_ids, project_id, start_date, end_date,
        estimated_time, total_time, completed_in, change_in_stages, files,
        created_by, created_at, updated_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
      RETURNING ${TASK_BASE_COLUMNS}`,
      [
        id,
        data.title,
        data.description ?? null,
        data.status ?? 'todo',
        data.priority ?? 'medium',
        data.due_date ?? null,
        data.assigned_to ?? null,
        contactIds.length ? contactIds : null,
        data.project_id ?? null,
        data.start_date ?? null,
        data.end_date ?? null,
        data.estimated_time ?? null,
        0,
        null,
        changeInStages,
        files,
        data.createdBy,
        now,
        now,
      ]
    );

    if (!result.rows[0]) return null;

    await invalidateLinkedContactCaches(contactIds);
    return findById(result.rows[0].id);
  };

  const update = async (id: string, data: Record<string, any>) => {
    const existingTask = await findById(id);
    const fields: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    for (const key of Object.keys(UPDATABLE_FIELDS)) {
      if (data[key] !== undefined) {
        if (key === 'change_in_stages') {
          fields.push(`${UPDATABLE_FIELDS[key]} = $${i}`);
          values.push(JSON.stringify(data[key] ?? []));
          i++;
          continue;
        }
        if (key === 'files') {
          fields.push(`${UPDATABLE_FIELDS[key]} = $${i}`);
          values.push(Array.isArray(data[key]) ? data[key] : []);
          i++;
          continue;
        }
        if (key === 'contact_ids') {
          fields.push(`${UPDATABLE_FIELDS[key]} = $${i}`);
          const normalizedContactIds = normalizeContactIds(data[key]);
          values.push(normalizedContactIds.length ? normalizedContactIds : null);
          i++;
          continue;
        }
        fields.push(`${UPDATABLE_FIELDS[key]} = $${i}`);
        values.push(data[key]);
        i++;
      }
    }

    if (!fields.length) return existingTask;

    fields.push(`updated_at = $${i}`);
    values.push(new Date(), id);

    const result = await Database.query(
      `UPDATE tasks
       SET ${fields.join(', ')}
       WHERE id = $${i + 1}
       RETURNING id`,
      values
    );

    if (!result.rows[0]) return null;

    await cacheDel(`task:${id}`);
    const updatedTask = await findById(result.rows[0].id);
    const linkedContactIds = Array.from(
      new Set([
        ...normalizeContactIds((existingTask as any)?.contact_ids),
        ...normalizeContactIds((updatedTask as any)?.contact_ids),
      ])
    );
    await invalidateLinkedContactCaches(linkedContactIds);
    return updatedTask;
  };

  const updateTimeTracking = async (id: string, timeSpent: number) => {
    const result = await Database.query(
      `UPDATE tasks
       SET total_time = COALESCE(total_time, 0) + $1,
           updated_at = $2
       WHERE id = $3
       RETURNING id`,
      [timeSpent, new Date(), id]
    );

    if (!result.rows[0]) return null;

    await cacheDel(`task:${id}`);
    return findById(result.rows[0].id);
  };

  const findAll = async (filters: Record<string, any> = {}) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (Array.isArray(filters.for_user_ids) && filters.for_user_ids.length > 0) {
      conditions.push(`(t.assigned_to = ANY($${i}::uuid[]) OR t.created_by = ANY($${i}::uuid[]))`);
      values.push(filters.for_user_ids);
      i++;
    } else if (filters.for_user_id) {
      conditions.push(`(t.assigned_to = $${i} OR t.created_by = $${i})`);
      values.push(filters.for_user_id);
      i++;
    }

    if (filters.visibility_user_id) {
      const valIndex = i;
      values.push(filters.visibility_user_id);
      i++;

      if (!filters.visibility_can_read_all) {
        conditions.push(`(t.assigned_to = $${valIndex} OR t.created_by = $${valIndex})`);
      } else {
        conditions.push(`(
          t.assigned_to = $${valIndex}
          OR t.created_by = $${valIndex}
          OR t.project_id IS NULL
          OR $${valIndex} = ANY(COALESCE(p.assigned_to, ARRAY[]::uuid[]))
        )`);
      }
    }

    if (filters.assigned_to) {
      conditions.push(`t.assigned_to = $${i}`);
      values.push(filters.assigned_to);
      i++;
    }

    if (filters.assigned_to_query) {
      conditions.push(`(COALESCE(u.full_name, '') ILIKE $${i} OR COALESCE(u.email, '') ILIKE $${i})`);
      values.push(`%${filters.assigned_to_query}%`);
      i++;
    }

    if (filters.created_by) {
      conditions.push(`t.created_by = $${i}`);
      values.push(filters.created_by);
      i++;
    }

    if (filters.created_by_query) {
      conditions.push(`(COALESCE(cu.full_name, '') ILIKE $${i} OR COALESCE(cu.email, '') ILIKE $${i})`);
      values.push(`%${filters.created_by_query}%`);
      i++;
    }

    if (filters.status) {
      conditions.push(`t.status = $${i}`);
      values.push(filters.status);
      i++;
    }

    if (filters.priority) {
      conditions.push(`t.priority = $${i}`);
      values.push(filters.priority);
      i++;
    }

    if (filters.project_id) {
      conditions.push(`t.project_id = $${i}`);
      values.push(filters.project_id);
      i++;
    }

    if (filters.project_query) {
      conditions.push(`COALESCE(p.name, '') ILIKE $${i}`);
      values.push(`%${filters.project_query}%`);
      i++;
    }

    if (filters.due_date_from) {
      conditions.push(`t.due_date >= $${i}`);
      values.push(filters.due_date_from);
      i++;
    }

    if (filters.due_date_to) {
      conditions.push(`t.due_date <= $${i}`);
      values.push(filters.due_date_to);
      i++;
    }

    if (filters.start_date_from) {
      conditions.push(`t.start_date >= $${i}`);
      values.push(filters.start_date_from);
      i++;
    }

    if (filters.start_date_to) {
      conditions.push(`t.start_date <= $${i}`);
      values.push(filters.start_date_to);
      i++;
    }

    if (filters.end_date_from) {
      conditions.push(`t.end_date >= $${i}`);
      values.push(filters.end_date_from);
      i++;
    }

    if (filters.end_date_to) {
      conditions.push(`t.end_date <= $${i}`);
      values.push(filters.end_date_to);
      i++;
    }

    if (filters.created_at_from) {
      conditions.push(`t.created_at >= $${i}`);
      values.push(filters.created_at_from);
      i++;
    }

    if (filters.created_at_to) {
      conditions.push(`t.created_at <= $${i}`);
      values.push(filters.created_at_to);
      i++;
    }

    if (filters.updated_at_from) {
      conditions.push(`t.updated_at >= $${i}`);
      values.push(filters.updated_at_from);
      i++;
    }

    if (filters.updated_at_to) {
      conditions.push(`t.updated_at <= $${i}`);
      values.push(filters.updated_at_to);
      i++;
    }

    if (filters.search) {
      conditions.push(`(t.title ILIKE $${i} OR COALESCE(t.description, '') ILIKE $${i})`);
      values.push(`%${filters.search}%`);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sortBy = ALLOWED_SORT_COLUMNS.has(filters.sortBy) ? filters.sortBy : 'created_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const limit = filters.limit ?? 10;
    const offset = ((filters.page ?? 1) - 1) * limit;

    const [countResult, dataResult, countsByStatusResult] = await Promise.all([
      Database.query(
        `SELECT COUNT(t.id)::int AS total
         FROM tasks t
         ${TASK_JOINS}
         ${where}`,
        values
      ),
      Database.query(
        `SELECT ${TASK_SELECT_COLUMNS}
         FROM tasks t
         ${TASK_JOINS}
         ${where}
         ORDER BY t.${sortBy} ${sortOrder}
         LIMIT $${i} OFFSET $${i + 1}`,
        [...values, limit, offset]
      ),
      Database.query(
        `SELECT t.status, COUNT(t.id)::int AS count
         FROM tasks t
         ${TASK_JOINS}
         ${where}
         GROUP BY t.status`,
        values
      ),
    ]);

    const tasks = await enrichTaskHistoryNames(dataResult.rows.map(mapRow));

    const countsByStatus = countsByStatusResult.rows.reduce((acc: Record<string, number>, row: any) => {
      acc[row.status] = row.count;
      return acc;
    }, {});

    return {
      tasks,
      total: countResult.rows[0]?.total ?? 0,
      countsByStatus,
    };
  };

  const listAssignableUsers = async () => {
    const result = await Database.query(
      `SELECT
        u.id,
        u.email,
        u.full_name,
        r.name AS role,
        CASE
          WHEN u.permissions IS NULL THEN
            CASE
              WHEN r.name = 'super_admin' THEN ARRAY['*']::text[]
              ELSE COALESCE(
                ARRAY(
                  SELECT p.name
                  FROM permissions p
                  WHERE r.name = ANY(p.roles)
                  AND p.is_active = true
                ),
                ARRAY[]::text[]
              )
            END
          ELSE u.permissions
        END AS permissions
       FROM users u
       LEFT JOIN roles r ON u.role_id = r.id
       WHERE u.is_active = true`
    );

    return result.rows
      .map((row: any) => ({
        id: row.id as string,
        email: row.email as string,
        full_name: row.full_name as string,
        role: row.role as string | null,
      }))
      .filter((user: { role: string | null }) =>
          user.role !== 'client' &&  user.role !== 'super_admin'
      )
      .map((user: { id: string; email: string; full_name: string }) => ({
        id: user.id,
        email: user.email,
        full_name: user.full_name,
      }));
  };

  const findDueSoonTasks = async (fromDate: Date, toDate: Date) => {
    const result = await Database.query(
      `SELECT ${TASK_SELECT_COLUMNS}
       FROM tasks t
       ${TASK_JOINS}
       WHERE t.assigned_to IS NOT NULL
         AND t.due_date IS NOT NULL
         AND t.status NOT IN ('completed', 'cancelled')
         AND t.due_date > $1
         AND t.due_date <= $2
       ORDER BY t.due_date ASC`,
      [fromDate, toDate]
    );

    return enrichTaskHistoryNames(result.rows.map(mapRow));
  };

  const findOverdueTasks = async (asOfDate: Date) => {
    const result = await Database.query(
      `SELECT ${TASK_SELECT_COLUMNS}
       FROM tasks t
       ${TASK_JOINS}
       WHERE t.assigned_to IS NOT NULL
         AND t.due_date IS NOT NULL
         AND t.status NOT IN ('completed', 'cancelled')
         AND t.due_date < $1
       ORDER BY t.due_date ASC`,
      [asOfDate]
    );

    return enrichTaskHistoryNames(result.rows.map(mapRow));
  };

  const listProjects = async () => {
    const result = await Database.query(
      `SELECT id, name
       FROM projects
       ORDER BY created_at DESC`
    );
    return result.rows.map((row: any) => ({
      id: row.id as string,
      name: row.name as string,
    }));
  };

  const deleteById = async (id: string): Promise<void> => {
    await Database.query(`DELETE FROM tasks WHERE id = $1`, [id]);
    await cacheDel(`task:${id}`);
  };

  return {
    create,
    findById,
    update,
    findAll,
    updateTimeTracking,
    deleteById,
    listAssignableUsers,
    findDueSoonTasks,
    findOverdueTasks,
    listProjects,
  };
};

export default makeTaskModel;
