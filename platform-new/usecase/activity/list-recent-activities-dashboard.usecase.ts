const listRecentActivitiesDashboardUsecase = ({
  activityModel,
  AuthorizationError,
  logger,
}: any) => {
  return async (filters: any, userId: string, userPermissions: string[]) => {
    logger.info("Listing recent dashboard activities", {
      userId,
      filters,
    });

    const isSuperAdmin = userPermissions.includes("*");

    const canReadAll =
      userPermissions.includes("activity:read:all") ||
      userPermissions.includes("activity:manage") ||
      isSuperAdmin;
    const canReadOwn =
      userPermissions.includes("activity:read:own") || canReadAll;

    if (!canReadAll && !canReadOwn) {
      throw new AuthorizationError("You do not have permission to view recent activities");
    }

    // Activity visibility is scoped by project access, not just activity permissions.
    // Even with activity:read:all, the user should only see activities from
    // projects they have access to — unless they also have project:read:all.
    const hasFullProjectAccess =
      isSuperAdmin ||
      userPermissions.includes("project:read:all");

    const hasAssignedProjectAccess =
      userPermissions.includes("project:read:assigned") || hasFullProjectAccess;
    const hasOwnProjectAccess =
      userPermissions.includes("project:read:own") || hasFullProjectAccess;

    let scope: "all" | "assigned" | "own" | "assigned_or_own";

    if (hasFullProjectAccess && canReadAll) {
      scope = "all";
    } else if (hasAssignedProjectAccess && hasOwnProjectAccess) {
      scope = "assigned_or_own";
    } else if (hasAssignedProjectAccess) {
      scope = "assigned";
    } else if (hasOwnProjectAccess) {
      scope = "own";
    } else {
      // Fallback: user has activity permissions but no explicit project permissions.
      // Scope to their own created activities / assigned projects as a safe default.
      scope = "assigned_or_own";
    }

    logger.info("Dashboard activity scope resolved", {
      userId,
      scope,
      activityAccess: { canReadAll, canReadOwn },
      projectAccess: { hasFullProjectAccess, hasAssignedProjectAccess, hasOwnProjectAccess },
    });

    const result = await activityModel.listDashboardActivities(
      {
        project_id: filters.project_id,
        date_from: filters.date_from,
        date_to: filters.date_to,
        limit: filters.limit ?? 10,
      },
      {
        scope,
        userId,
      },
    );

    return {
      activities: result.data,
      total: result.total,
    };
  };
};

export default listRecentActivitiesDashboardUsecase;


