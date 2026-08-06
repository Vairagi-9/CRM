const TASK_STATUS_FILTER_ALIASES: Record<string, string> = {
  todo: 'todo',
  inprogress: 'inprogress',
  pending: 'pause',
  pendding: 'pause',
  pause: 'pause',
  paused: 'pause',
  completed: 'completed',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  cancele: 'cancelled',
};

const normalizeStatusFilter = (value: unknown) => {
  if (typeof value !== 'string') return value;

  const normalized = value.trim().toLowerCase().replace(/[\s_-]+/g, '');
  return TASK_STATUS_FILTER_ALIASES[normalized] ?? value;
};

const listTasksUsecase = ({ taskModel, getPaginationMeta, logger }: any) => {
  return async (
    filters: any,
    userId: string,
    userRole: string,
    userPermissions: string[] = [],
    enforceScopedUsers: boolean = false,
  ) => {
    const queryFilters = {
      ...(filters ?? {}),
      status: normalizeStatusFilter(filters?.status),
    };

    const isSuperAdmin = userRole === 'super_admin';
    const hasFullAccess =
      userPermissions.includes('*') ||
      userPermissions.includes('task:manage') ||
      isSuperAdmin;

    const canReadAll =
      userPermissions.includes('task:read:all') ||
      hasFullAccess;

    const canReadAssigned =
      userPermissions.includes('task:read:assigned') ||
      canReadAll;

    if (!canReadAll && !canReadAssigned) {
      logger.warn('User lacks task read permissions, returning empty list', { userId });
      return {
        tasks: [],
        pagination: getPaginationMeta(0, {
          page: queryFilters.page ?? 1,
          limit: queryFilters.limit ?? 10,
          sortBy: queryFilters.sortBy ?? 'created_at',
          sortOrder: queryFilters.sortOrder ?? 'desc',
        }),
      };
    }

    if (!hasFullAccess) {
      queryFilters.visibility_user_id = userId;
      queryFilters.visibility_can_read_all = canReadAll && !enforceScopedUsers;
    }

    const { tasks, total, countsByStatus } = await taskModel.findAll(queryFilters);

    logger.info('Tasks fetched', { userId, total, page: queryFilters.page ?? 1 });

    const pagination = getPaginationMeta(total, {
      page: queryFilters.page ?? 1,
      limit: queryFilters.limit ?? 10,
      sortBy: queryFilters.sortBy ?? 'created_at',
      sortOrder: queryFilters.sortOrder ?? 'desc',
    });

    return { tasks, pagination, countsByStatus };
  };
};

export default listTasksUsecase;
