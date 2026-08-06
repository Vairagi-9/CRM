const makeNotificationModel = ({ Database, uuidv7 }: any) => {
  const create = async (userId: string, title: string, body: string, data?: any) => {
    const id = uuidv7();
    const result = await Database.query(
      `INSERT INTO notifications (id, user_id, title, body, data)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, created_at`,
      [id, userId, title, body, data ? JSON.stringify(data) : null]
    );
    if (!result.rows[0]) return null;
    return {
      id: result.rows[0].id,
      userId,
      title,
      body,
      data,
      read_at: null,
      created_at: result.rows[0].created_at,
    };
  };

  const getFilterClause = (filterType: string, paramIndex: number) => {
    switch (filterType) {
      case 'activity':
        return { clause: `data->>'type' IN ('activity_comment', 'activity_created', 'activity_deleted')`, requiresParam: false };
      case 'task':
        return { clause: `data->>'type' IN ('task_comment', 'task_cancelled', 'task_due_date_updated', 'task_completed', 'task_assignment', 'task_due_soon', 'task_overdue', 'task_assigned')`, requiresParam: false };
      case 'ticket':
        return { clause: `data->>'type' IN ('ticket_comment', 'ticket_updated', 'ticket_reassigned', 'ticket_created')`, requiresParam: false };
      case 'follow_up':
        return { clause: `data->>'type' IN ('follow_up_comment', 'follow_up_status_changed', 'next_follow_up_due_soon', 'closing_date_due_soon')`, requiresParam: false };
      case 'project':
        return { clause: `data->>'type' IN ('project_created', 'project_stage_plan_updated', 'project_stage_reopened', 'project_assigned', 'project_stages_updated', 'project_stage_changed')`, requiresParam: false };
      case 'invoice':
        return { clause: `data->>'type' IN ('invoice_created', 'invoice_updated')`, requiresParam: false };
      case 'lead':
        return { clause: `data->>'type' IN ('lead_created', 'lead_assigned', 'lead_access_granted')`, requiresParam: false };
      case 'report':
        return { clause: `(data->>'reportTargetId' IS NOT NULL)`, requiresParam: false };
      case 'announcement':
        return { clause: `data->>'type' IN ('announcement_comment', 'announcment_comment')`, requiresParam: false };
      default:
        // Handle all other dynamically added modules seamlessly by matching their prefix
        if (['expense', 'order', 'inventory', 'document', 'contact', 'company', 'testing_device', 'user', 'stage', 'stages'].includes(filterType)) {
          return { clause: `data->>'type' LIKE $${paramIndex}`, paramValue: `${filterType}_%`, requiresParam: true };
        }
        return { clause: `data->>'type' = $${paramIndex}`, requiresParam: true };
    }
  };

  const findByUserId = async (userId: string, limit: number = 20, offset: number = 0, type?: string) => {
    let query = `SELECT * FROM notifications WHERE user_id = $1`;
    const params: any[] = [userId];

    if (type) {
      const { clause, requiresParam, paramValue } = getFilterClause(type, params.length + 1);
      query += ` AND ${clause}`;
      if (requiresParam) {
        params.push(paramValue !== undefined ? paramValue : type);
      }
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await Database.query(query, params);
    return result.rows;
  };

  const markAsRead = async (id: string, userId: string) => {
    const result = await Database.query(
      `UPDATE notifications
       SET read_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, userId]
    );
    return result.rows[0] || null;
  };

  const markAllAsRead = async (userId: string) => {
    const result = await Database.query(
      `UPDATE notifications
       SET read_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND read_at IS NULL
       RETURNING id`,
      [userId]
    );

    return {
      updatedCount: result.rows.length,
    };
  };

  const countTotal = async (userId: string, type?: string): Promise<number> => {
    let query = `SELECT COUNT(*)::int FROM notifications WHERE user_id = $1`;
    const params: any[] = [userId];

    if (type) {
      const { clause, requiresParam, paramValue } = getFilterClause(type, params.length + 1);
      query += ` AND ${clause}`;
      if (requiresParam) {
        params.push(paramValue !== undefined ? paramValue : type);
      }
    }

    const result = await Database.query(query, params);
    return parseInt(result.rows[0].count);
  };

  const countUnread = async (userId: string): Promise<number> => {
    let query = `SELECT COUNT(*)::int FROM notifications WHERE user_id = $1 AND read_at IS NULL`;
    const params: any[] = [userId];

    const result = await Database.query(query, params);
    return parseInt(result.rows[0].count);
  };

  const existsByEvent = async ({
    userId,
    type,
    taskId,
    eventKey,
  }: {
    userId: string;
    type: string;
    taskId?: string | null;
    eventKey?: string | null;
  }) => {
    const result = await Database.query(
      `SELECT 1
       FROM notifications
       WHERE user_id = $1
         AND data->>'type' = $2
         AND ($3::text IS NULL OR data->>'taskId' = $3)
         AND ($4::text IS NULL OR data->>'eventKey' = $4)
       LIMIT 1`,
      [userId, type, taskId ?? null, eventKey ?? null]
    );

    return Boolean(result.rows[0]);
  };

  const deleteOlderThanDays = async (days: number) => {
    const safeDays = Number.isFinite(days) ? Math.floor(days) : 0;
    if (safeDays <= 0) {
      return { deletedCount: 0 };
    }

    const result = await Database.query(
      `DELETE FROM notifications
       WHERE created_at < (CURRENT_TIMESTAMP - ($1::int * INTERVAL '1 day'))
       RETURNING id`,
      [safeDays]
    );

    return { deletedCount: result.rows.length };
  };

  return { create, findByUserId, markAsRead, markAllAsRead, countUnread, countTotal, existsByEvent, deleteOlderThanDays };
};

export default makeNotificationModel;
