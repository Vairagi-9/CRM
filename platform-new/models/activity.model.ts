const ACTIVITY_BASE_COLUMNS = `
  id, name, description, expected_start_date, expected_end_date,
  current_stage_id, project_id, files,
  created_by, created_at, updated_at, updated_by, deleted_at, deleted_by
`;
 
const ACTIVITY_SELECT_COLUMNS = `
  a.id, a.name, a.description, a.expected_start_date, a.expected_end_date,
  a.current_stage_id, a.project_id, a.files,
  a.created_by, a.created_at, a.updated_at, a.updated_by, a.deleted_at, a.deleted_by,
  cu.full_name AS created_by_name,
  cu.avatar_url AS created_by_avatar_url,
  p.name AS project_name
`;
 
const ACTIVITY_JOINS = `
  LEFT JOIN users cu ON a.created_by = cu.id
  LEFT JOIN projects p ON a.project_id = p.id
`;
 
const CACHE_TTL = 150;
 
const makeActivityModel = ({
  Database,
  uuidv7,
  cacheGet,
  cacheSet,
  cacheDel,
}: any) => {
  const mapRow = (row: Record<string, unknown>) => row as any;
 
  const findById = async (id: string) => {
    const cacheKey = `activity:${id}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;
 
    const result = await Database.query(
      `SELECT ${ACTIVITY_SELECT_COLUMNS}
       FROM activities a
       ${ACTIVITY_JOINS}
       WHERE a.id = $1 AND a.deleted_at IS NULL`,
      [id],
    );
 
    if (!result.rows[0]) return null;
 
    const activity = mapRow(result.rows[0]);
    await cacheSet(cacheKey, activity, CACHE_TTL);
    return activity;
  };
 
  const getProjectById = async (projectId: string) => {
    const cacheKey = `project:${projectId}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;
 
    const result = await Database.query(
        `SELECT id, name, is_active, stage_id, assigned_to, created_by FROM projects WHERE id = $1`,
      [projectId],
    );
 
    if (!result.rows[0]) return null;
 
    const project = result.rows[0];
    await cacheSet(cacheKey, project, 150); // Cache for 2.5 minutes
    return project;
  };
 
  const create = async (data: any) => {
    const now = new Date();
    const id = uuidv7();
 
    const result = await Database.query(
      `INSERT INTO activities (
        id, name, description, expected_start_date, expected_end_date,
        current_stage_id, project_id, files, created_by, created_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING ${ACTIVITY_BASE_COLUMNS}`,
      [
        id,
        data.name,
        data.description ?? null,
        data.expected_start_date ?? null,
        data.expected_end_date ?? null,
        data.current_stage_id ?? null,
        data.project_id,
        data.files || null,
        data.createdBy,
        now
      ],
    );
 
    if (!result.rows[0]) return null;
 
    return findById(result.rows[0].id);
  };
 
  const list = async (projectId: string, filters: Record<string, any> = {}) => {
    // STEP 1: Build WHERE conditions
    const conditions: string[] = [
      "a.project_id = $1", // Filter by project
      "a.deleted_at IS NULL", // Only non-deleted
    ];
    const values: unknown[] = [projectId];
    let i = 2;
 
    // STEP 2: Add optional filters
    if (filters.created_by) {
      conditions.push(`a.created_by = $${i}`);
      values.push(filters.created_by);
      i++;
    }
 
    if (filters.search) {
      conditions.push(
        `(a.name ILIKE $${i} OR COALESCE(a.description, '') ILIKE $${i})`,
      );
      values.push(`%${filters.search}%`);
      i++;
    }
 
    // STEP 3: Build WHERE clause
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
 
    // STEP 4: Build sorting
    // Map camelCase to snake_case for database columns
    const sortByMap: Record<string, string> = {
      createdAt: "created_at",
      updatedAt: "updated_at",
      name: "name",
      expectedStartDate: "expected_start_date",
      expectedEndDate: "expected_end_date",
    };
 
    const sortBy = filters.sortBy || "createdAt";
    const dbSortBy = sortByMap[sortBy] || "created_at";
    const sortOrder = filters.sortOrder === "asc" ? "ASC" : "DESC";
 
    // STEP 5: Pagination
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const offset = (page - 1) * limit;
 
    // STEP 6: Execute queries
    const [countResult, dataResult] = await Promise.all([
      Database.query(
        `SELECT COUNT(a.id)::int AS total FROM activities a ${where}`,
        values,
      ),
      Database.query(
        `SELECT ${ACTIVITY_SELECT_COLUMNS}
         FROM activities a
         ${ACTIVITY_JOINS}
         ${where}
         ORDER BY a.${dbSortBy} ${sortOrder}
         LIMIT $${i} OFFSET $${i + 1}`,
        [...values, limit, offset],
      ),
    ]);
 
    return {
      data: dataResult.rows.map(mapRow),
      total: countResult.rows[0]?.total ?? 0,
    };
  };
 
  const update = async (activityId: string, data: any, userId: string) => {
    const now = new Date();
    const cacheKey = `activity:${activityId}`;
 
    const result = await Database.query(
      `UPDATE activities SET
       name = COALESCE($2, name),
       description = COALESCE($3, description),
       expected_start_date = COALESCE($4, expected_start_date),
       expected_end_date = COALESCE($5, expected_end_date),
       files = COALESCE($6, files),
       updated_at = $7,
       updated_by = $8
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING ${ACTIVITY_BASE_COLUMNS}`,
      [
        activityId,
        data.name,
        data.description,
        data.expected_start_date,
        data.expected_end_date,
        data.files || null,
        now,
        userId,
      ],
    );
 
    await cacheDel(cacheKey);
    return result.rows[0] ? findById(result.rows[0].id) : null;
  };
 
  const detectChanges = (original: any, updates: any) => {
    const changedFields: string[] = [];
    const trackableFields = [
      "name",
      "description",
      "expected_start_date",
      "expected_end_date",
      "files",
    ];
 
    trackableFields.forEach((field) => {
      if (updates[field] !== undefined && updates[field] !== original[field]) {
        changedFields.push(field);
      }
    });
 
    return {
      hasChanges: changedFields.length > 0,
      changedFields,
    };
  };
 
  const listCreatedByUser = async (
    userId: string,
    filters: Record<string, any> = {},
  ) => {
    // STEP 1: Build WHERE conditions
    const conditions: string[] = [
      "a.created_by = $1", // Filter by creator user
      "a.deleted_at IS NULL", // Only non-deleted
    ];
    const values: unknown[] = [userId];
    let i = 2;
 
    // STEP 2: Add optional filters
    // Filter by project
    if (filters.project_id) {
      conditions.push(`a.project_id = $${i}`);
      values.push(filters.project_id);
      i++;
    }
 
    // Search in name and description
    if (filters.search) {
      conditions.push(
        `(a.name ILIKE $${i} OR COALESCE(a.description, '') ILIKE $${i})`,
      );
      values.push(`%${filters.search}%`);
      i++;
    }
 
    // STEP 3: Build WHERE clause
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
 
    // STEP 4: Build sorting
    const sortByMap: Record<string, string> = {
      createdAt: "created_at",
      updatedAt: "updated_at",
      name: "name",
      expectedStartDate: "expected_start_date",
      expectedEndDate: "expected_end_date",
    };
 
    const sortBy = filters.sortBy || "createdAt";
    const dbSortBy = sortByMap[sortBy] || "created_at";
    const sortOrder = filters.sortOrder === "asc" ? "ASC" : "DESC";
 
    // STEP 5: Pagination
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const offset = (page - 1) * limit;
 
    // STEP 6: Execute queries
    const [countResult, dataResult] = await Promise.all([
      Database.query(
        `SELECT COUNT(a.id)::int AS total FROM activities a ${where}`,
        values,
      ),
      Database.query(
        `SELECT ${ACTIVITY_SELECT_COLUMNS}
         FROM activities a
         ${ACTIVITY_JOINS}
         ${where}
         ORDER BY a.${dbSortBy} ${sortOrder}
         LIMIT $${i} OFFSET $${i + 1}`,
        [...values, limit, offset],
      ),
    ]);
 
    return {
      data: dataResult.rows.map(mapRow),
      total: countResult.rows[0]?.total ?? 0,
    };
  };

  const listDashboardActivities = async (
    filters: Record<string, any> = {},
    access: {
      scope: "all" | "assigned" | "own" | "assigned_or_own";
      userId: string;
    },
  ) => {
    const conditions: string[] = ["a.deleted_at IS NULL"];
    const values: unknown[] = [];
    let i = 1;

    if (filters.project_id) {
      conditions.push(`a.project_id = $${i}`);
      values.push(filters.project_id);
      i++;
    }

    if (filters.date_from) {
      conditions.push(`DATE(a.created_at) >= $${i}::date`);
      values.push(filters.date_from);
      i++;
    }

    if (filters.date_to) {
      conditions.push(`DATE(a.created_at) <= $${i}::date`);
      values.push(filters.date_to);
      i++;
    }

    if (access.scope === "assigned") {
      conditions.push(
        `EXISTS (
          SELECT 1
          FROM projects visibility_project
          WHERE visibility_project.id = a.project_id
            AND $${i} = ANY(COALESCE(visibility_project.assigned_to, ARRAY[]::uuid[]))
        )`,
      );
      values.push(access.userId);
      i++;
    }

    if (access.scope === "own") {
      conditions.push(
        `(a.created_by = $${i} OR EXISTS (
          SELECT 1
          FROM projects visibility_project
          WHERE visibility_project.id = a.project_id
            AND visibility_project.created_by = $${i}
        ))`,
      );
      values.push(access.userId);
      i++;
    }

    if (access.scope === "assigned_or_own") {
      conditions.push(
        `(a.created_by = $${i}
          OR EXISTS (
            SELECT 1
            FROM projects visibility_project
            WHERE visibility_project.id = a.project_id
              AND (
                $${i} = ANY(COALESCE(visibility_project.assigned_to, ARRAY[]::uuid[]))
                OR visibility_project.created_by = $${i}
              )
          ))`,
      );
      values.push(access.userId);
      i++;
    }

    const where = `WHERE ${conditions.join(" AND ")}`;
    const limit = Math.min(Math.max(Number(filters.limit ?? 10), 1), 50);

    const [countResult, dataResult] = await Promise.all([
      Database.query(
        `SELECT COUNT(a.id)::int AS total
         FROM activities a
         ${where}`,
        values,
      ),
      Database.query(
        `SELECT ${ACTIVITY_SELECT_COLUMNS}
         FROM activities a
         ${ACTIVITY_JOINS}
         ${where}
         ORDER BY a.created_at DESC, a.id DESC
         LIMIT $${i}`,
        [...values, limit],
      ),
    ]);

    return {
      data: dataResult.rows.map(mapRow),
      total: countResult.rows[0]?.total ?? 0,
    };
  };
 
  const getUserInfo = async (userId: string) => {
    const cacheKey = `user:info:${userId}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;
 
    const result = await Database.query(
      `SELECT id, full_name as name, email FROM users WHERE id = $1`,
      [userId],
    );
 
    if (!result.rows[0]) return null;
 
    const userInfo = result.rows[0];
    await cacheSet(cacheKey, userInfo, 150); // Cache for 2.5 minutes
    return userInfo;
  };
 
  const hardDeleteByProjectId = async (projectId: string): Promise<number> => {
    try {
      await Database.query('BEGIN');

      const activitiesResult = await Database.query(
        `SELECT id FROM activities WHERE project_id = $1`,
        [projectId],
      );

      const activityIds: string[] = activitiesResult.rows.map((r: any) => r.id);

      if (activityIds.length > 0) {
        await Database.query(
          `DELETE FROM comments WHERE entity_name = 'activity' AND entity_id = ANY($1::uuid[])`,
          [activityIds],
        );

        await Database.query(
          `DELETE FROM activities WHERE project_id = $1`,
          [projectId],
        );
      }

      await Database.query('COMMIT');

      for (const id of activityIds) {
        await cacheDel(`activity:${id}`);
        await cacheDel(`activity:${id}:comments`);
      }

      return activityIds.length;
    } catch (error) {
      await Database.query('ROLLBACK');
      throw error;
    }
  };

  const hardDeleteActivity = async (activityId: string, userId: string) => {
    const relatedDataCleaned: string[] = [];
 
    try {
      await Database.query("BEGIN");
 
      // Delete activity comments using the actual schema
      const commentsResult = await Database.query(
        `DELETE FROM comments WHERE entity_name = 'activity' AND entity_id = $1`,
        [activityId],
      );
 
      if (commentsResult.rowCount > 0) {
        relatedDataCleaned.push(`${commentsResult.rowCount} comments`);
      }
 
      // Finally delete the activity
      const activityResult = await Database.query(
        `DELETE FROM activities WHERE id = $1`,
        [activityId],
      );
 
      if (activityResult.rowCount === 0) {
        await Database.query("ROLLBACK");
        return { success: false, error: "Activity not found" };
      }
 
      await Database.query("COMMIT");
 
      await cacheDel(`activity:${activityId}`);
      await cacheDel(`activity:${activityId}:comments`);
 
      return {
        success: true,
        relatedDataCleaned,
      };
    } catch (error) {
      await Database.query("ROLLBACK");
      throw error;
    }
  };
 
  const getActivityOverview = async (filters: any) => {
    const { conditions, values } = buildStatsConditions(filters);
 
    const result = await Database.query(
      `SELECT
       COUNT(*) as total,
       COUNT(CASE WHEN expected_end_date < NOW() THEN 1 END) as overdue
     FROM activities a
     ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}`,
      values,
    );
 
    return result.rows[0];
  };
 
  const getActivityByProject = async (filters: any) => {
    const { conditions, values } = buildStatsConditions(filters);
 
    const result = await Database.query(
      `SELECT
       p.id as project_id,
       p.name as project_name,
       COUNT(a.id) as total_activities
     FROM activities a
     LEFT JOIN projects p ON a.project_id = p.id
     ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
     GROUP BY p.id, p.name
     ORDER BY total_activities DESC`,
      values,
    );
 
    return result.rows;
  };
 
  const getActivityByUser = async (filters: any) => {
    const { conditions, values } = buildStatsConditions(filters);
 
    const result = await Database.query(
      `SELECT
       u.id as user_id,
       u.full_name as user_name,
       u.email,
       COUNT(a.id) as total_created
     FROM activities a
     LEFT JOIN users u ON a.created_by = u.id
     ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
     GROUP BY u.id, u.full_name, u.email
     ORDER BY total_created DESC`,
      values,
    );
 
    return result.rows;
  };
 
  const getActivityTimeline = async (filters: any) => {
    const { conditions, values } = buildStatsConditions(filters);
 
    const result = await Database.query(
      `SELECT
       DATE(created_at) as date,
       COUNT(*) as created
     FROM activities a
     ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
     GROUP BY DATE(created_at)
     ORDER BY date DESC
     LIMIT 30`,
      values,
    );
 
    return result.rows;
  };
 
  const getActivityPerformanceMetrics = async (filters: any) => {
    const { conditions, values } = buildStatsConditions(filters);
 
    const result = await Database.query(
      `SELECT
       COUNT(CASE WHEN expected_end_date < NOW() THEN 1 END) as overdue_count
     FROM activities a
     ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}`,
      values,
    );
 
    return result.rows[0];
  };
 
  const buildStatsConditions = (filters: any) => {
    const conditions: string[] = ["a.deleted_at IS NULL"];
    const values: any[] = [];
    let paramIndex = 1;
 
    if (filters.projectId) {
      conditions.push(`a.project_id = $${paramIndex}`);
      values.push(filters.projectId);
      paramIndex++;
    }
 
    if (
      filters.visibilityUserId &&
      filters.visibilityScope === "assigned"
    ) {
      conditions.push(
        `EXISTS (
          SELECT 1
          FROM projects visibility_project
          WHERE visibility_project.id = a.project_id
            AND $${paramIndex} = ANY(COALESCE(visibility_project.assigned_to, ARRAY[]::uuid[]))
        )`,
      );
      values.push(filters.visibilityUserId);
      paramIndex++;
    }

    if (filters.visibilityUserId && filters.visibilityScope === "own") {
      conditions.push(
        `(a.created_by = $${paramIndex} OR EXISTS (
          SELECT 1
          FROM projects visibility_project
          WHERE visibility_project.id = a.project_id
            AND visibility_project.created_by = $${paramIndex}
        ))`,
      );
      values.push(filters.visibilityUserId);
      paramIndex++;
    }

    if (
      filters.visibilityUserId &&
      filters.visibilityScope === "assigned_or_own"
    ) {
      conditions.push(
        `(a.created_by = $${paramIndex}
          OR EXISTS (
            SELECT 1
            FROM projects visibility_project
            WHERE visibility_project.id = a.project_id
              AND (
                $${paramIndex} = ANY(COALESCE(visibility_project.assigned_to, ARRAY[]::uuid[]))
                OR visibility_project.created_by = $${paramIndex}
              )
          ))`,
      );
      values.push(filters.visibilityUserId);
      paramIndex++;
    }

    if (filters.dateFrom) {
      conditions.push(`a.created_at >= $${paramIndex}`);
      values.push(filters.dateFrom);
      paramIndex++;
    }
 
    if (filters.dateTo) {
      conditions.push(`a.created_at <= $${paramIndex}`);
      values.push(filters.dateTo);
      paramIndex++;
    }
 
    return { conditions, values };
  };
 
  const getActivityComments = async (activityId: string) => {
    const cacheKey = `activity:${activityId}:comments`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;
 
    const result = await Database.query(
      `SELECT
       c.id,
       c.comment as content,
       c.audio,
       c.created_at,
       c.updated_at,
       u.id as author_id,
       u.full_name as author_name,
       u.email as author_email
     FROM comments c
     LEFT JOIN users u ON c.created_by = u.id
     WHERE c.entity_name = 'activity'
       AND c.entity_id = $1
     ORDER BY c.created_at DESC`,
      [activityId],
    );
 
    const comments = result.rows.map((row: any) => ({
      id: row.id,
      content: row.content,
      audio: row.audio ?? null,
      created_at: row.created_at,
      updated_at: row.updated_at,
      author: {
        id: row.author_id,
        name: row.author_name,
        email: row.author_email,
      },
    }));
 
    await cacheSet(cacheKey, comments, 150); // Cache for 2.5 minutes
    return comments;
  };
 
  return {
    create,
    findById,
    getProjectById,
    list,
    update,
    detectChanges,
    listCreatedByUser,
    listDashboardActivities,
    getUserInfo,
    hardDeleteActivity,
    hardDeleteByProjectId,
    getActivityOverview,
    getActivityByProject,
    getActivityByUser,
    getActivityTimeline,
    getActivityPerformanceMetrics,
    getActivityComments,
  };
};
 
export default makeActivityModel;
 
 
