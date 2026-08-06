const STATUSES = ['todo', 'inprogress', 'pause', 'completed', 'cancelled'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const getTaskStatisticsUsecase = ({ taskModel, logger }: any) => {
  return async (
    userId: string,
    userPermissions: string[],
    projectId?: string,
    scopedUserIds: string[] = [],
    enforceScopedUsers: boolean = false,
  ) => {
    logger.info('Fetching task statistics', {
      userId,
      projectId,
      scopedUserCount: scopedUserIds.length || 1,
      enforceScopedUsers,
    });

    const canReadAll = userPermissions.includes('task:read:all') || userPermissions.includes('task:manage') || userPermissions.includes('*');

    const filters: any = { limit: 5000 };

    if (projectId) filters.project_id = projectId;

    if (enforceScopedUsers || !canReadAll) {
      const validScopedUserIds = Array.isArray(scopedUserIds)
        ? scopedUserIds.filter((value) => typeof value === 'string' && value.trim().length > 0)
        : [];

      if (validScopedUserIds.length > 0) {
        filters.for_user_ids = validScopedUserIds;
      } else {
        filters.for_user_id = userId;
      }
    }

    const { tasks } = await taskModel.findAll(filters);

    const statistics: any = {
      total: tasks.length,
      byStatus: {},
      byPriority: {},
      overdue: 0,
      completedToday: 0,
    };

    STATUSES.forEach((s) => (statistics.byStatus[s] = 0));
    PRIORITIES.forEach((p) => (statistics.byPriority[p] = 0));

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    let totalCompletionTime = 0;
    let completedCount = 0;

    for (const task of tasks) {
      const status = task.status;
      const priority = task.priority;

      statistics.byStatus[status] = (statistics.byStatus[status] ?? 0) + 1;
      statistics.byPriority[priority] = (statistics.byPriority[priority] ?? 0) + 1;

      if (status !== 'completed' && task.due_date) {
        if (new Date(task.due_date) < new Date()) statistics.overdue++;
      }

      if (status === 'completed') {
        if (task.updated_at) {
          const d = new Date(task.updated_at);
          d.setHours(0, 0, 0, 0);
          if (d.getTime() === todayStart.getTime()) statistics.completedToday++;
        }
        if (task.completed_in != null) {
          totalCompletionTime += Number(task.completed_in);
          completedCount++;
        }
      }
    }

    if (completedCount > 0) {
      statistics.averageCompletionTime = Math.round(totalCompletionTime / completedCount);
    }

    logger.info('Task statistics computed', { userId, total: statistics.total, overdue: statistics.overdue });
    return statistics;
  };
};

export default getTaskStatisticsUsecase;
