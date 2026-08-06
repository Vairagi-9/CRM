const listActivitiesUsecase = ({
  activityModel,
  projectModel,
  getPaginationParams,
  getPaginationMeta,
  ValidationError,
  NotFoundError,
  logger,
}: any) => {
  return async (
    projectId: string,
    filters: any,
    userId: string,
    userPermissions: string[],
  ) => {
    logger.info("Listing activities for project", {
      projectId,
      userId,
      filters: {
        ...filters,
        search: filters.search ? "[REDACTED]" : undefined,
      },
    });

    if (!projectId) {
      throw new ValidationError("Project ID is required");
    }

    const isSuperAdmin = userPermissions.includes("*");

    const canReadAll =
      userPermissions.includes("activity:read:all") ||
      userPermissions.includes("activity:manage") ||
      isSuperAdmin;

    const canReadOwn =
      userPermissions.includes("activity:read:own") || canReadAll;

    if (!canReadAll && !canReadOwn) {
      logger.warn("User lacks permission to read activities", { userId });
      const paginationParams = getPaginationParams(filters);
      const pagination = getPaginationMeta(0, paginationParams);
      return {
        data: [],
        meta: pagination,
      };
    }

    const project = await projectModel.findById(projectId);
    if (!project) {
      throw new NotFoundError("Project");
    }

    const isAssignedToProject = Array.isArray(project.assigned_to)
      ? project.assigned_to.some((assignedUser: any) => assignedUser?.id === userId)
      : false;

    const isProjectCreator = project.created_by === userId;

    // Project access check applies to ALL users unless they have full project access.
    // activity:read:all means "can read all activities within accessible projects",
    // NOT "can read activities from any project regardless of project permissions".
    const hasFullProjectAccess =
      isSuperAdmin ||
      userPermissions.includes("project:read:all");

    if (!hasFullProjectAccess) {
      const hasProjectAccess = isAssignedToProject || isProjectCreator;

      if (!hasProjectAccess) {
        logger.warn("User is not allowed to view activities for this project", {
          userId,
          projectId,
          isAssignedToProject,
          isProjectCreator,
          hasActivityReadAll: canReadAll,
        });

        const paginationParams = getPaginationParams(filters);
        const pagination = getPaginationMeta(0, paginationParams);

        return {
          data: [],
          meta: pagination,
        };
      }
    }

    const paginationParams = getPaginationParams(filters);

    const queryFilters = {
      ...filters,
      page: paginationParams.page,
      limit: paginationParams.limit,
      sortBy: paginationParams.sortBy,
      sortOrder: paginationParams.sortOrder,
    };

    const { data: activities, total } = await activityModel.list(
      projectId,
      queryFilters,
    );

    const pagination = getPaginationMeta(total, paginationParams);

    logger.info("Activities retrieved for project", {
      projectId,
      userId,
      total,
      returned: activities.length,
      accessMode: hasFullProjectAccess
        ? "full_project_access"
        : "project_member",
    });

    return {
      data: activities,
      meta: pagination,
    };
  };
};

export default listActivitiesUsecase;

