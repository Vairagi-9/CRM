const getMyTasksUsecase = ({ taskModel, getPaginationMeta, AuthorizationError, logger }: any) => {
  return async (filters: any, userId: string, userPermissions: string[] = [], userRole?: string) => {
    const isSuperAdmin = userRole === 'super_admin';
    const canReadOwnTasks =
      isSuperAdmin ||
      userPermissions.includes('*') ||
      userPermissions.includes('task:read:all') ||
      userPermissions.includes('task:read:assigned') ||
      userPermissions.includes('task:manage');

    if (!canReadOwnTasks) {
      logger.warn('Unauthorized my tasks access attempt', { userId });
      throw new AuthorizationError('You do not have permission to view tasks.');
    }

    const queryFilters = {
      ...filters,
      for_user_id: userId,
    };

    // remove these — user can only see their own tasks
    delete queryFilters.assigned_to;
    delete queryFilters.created_by;

    const { tasks, total, countsByStatus } = await taskModel.findAll(queryFilters);

    logger.info('My tasks fetched', { userId, total, page: filters.page ?? 1 });

    const pagination = getPaginationMeta(total, {
      page: filters.page ?? 1,
      limit: filters.limit ?? 10,
      sortBy: filters.sortBy ?? 'created_at',
      sortOrder: filters.sortOrder ?? 'desc',
    });

    return { tasks, pagination, countsByStatus };
  };
};

export default getMyTasksUsecase;
