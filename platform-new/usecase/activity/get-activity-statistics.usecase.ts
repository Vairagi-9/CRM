const getActivityStatisticsUsecase = ({
  activityModel,
  AuthorizationError,
  logger,
}: any) => {
  return async (filters: any, userId: string, userPermissions: string[]) => {
    logger.info('Getting activity statistics', { userId, filters });

    const isSuperAdmin = userPermissions.includes('*');

    // Check activity permissions
    const canReadAll = userPermissions.includes('activity:read:all') || 
                      userPermissions.includes('activity:manage') || 
                      isSuperAdmin;

    const canReadOwn =
      userPermissions.includes('activity:read:own') || canReadAll;

    if (!canReadAll && !canReadOwn) {
      throw new AuthorizationError(
        'You do not have permission to view activity statistics',
      );
    }

    // Derive visibility scope from project permissions (not just activity permissions).
    // Even with activity:read:all, the user should only see stats from projects
    // they have access to — unless they also have project:read:all.
    const hasFullProjectAccess =
      isSuperAdmin ||
      userPermissions.includes('project:read:all');

    const hasAssignedProjectAccess =
      userPermissions.includes('project:read:assigned') || hasFullProjectAccess;
    const hasOwnProjectAccess =
      userPermissions.includes('project:read:own') || hasFullProjectAccess;

    const statsFilters = { ...filters };

    if (hasFullProjectAccess && canReadAll) {
      // No visibility filtering needed — user can see everything
    } else {
      statsFilters.visibilityUserId = userId;
      if (hasAssignedProjectAccess && hasOwnProjectAccess) {
        statsFilters.visibilityScope = 'assigned_or_own';
      } else if (hasAssignedProjectAccess) {
        statsFilters.visibilityScope = 'assigned';
      } else if (hasOwnProjectAccess) {
        statsFilters.visibilityScope = 'own';
      } else {
        // Safe fallback: scope to assigned or own projects
        statsFilters.visibilityScope = 'assigned_or_own';
      }
    }

    // Get comprehensive statistics
    const [
      overview,
      projectBreakdown,
      userBreakdown,
      timelineData,
      performanceMetrics
    ] = await Promise.all([
      activityModel.getActivityOverview(statsFilters),
      activityModel.getActivityByProject(statsFilters),
      activityModel.getActivityByUser(statsFilters),
      activityModel.getActivityTimeline(statsFilters),
      activityModel.getActivityPerformanceMetrics(statsFilters)
    ]);

    const effectiveScope = hasFullProjectAccess && canReadAll
      ? 'all'
      : statsFilters.visibilityScope ?? 'all';

    logger.info('Activity statistics retrieved', { 
      userId,
      totalActivities: overview.total,
      projectsCount: projectBreakdown.length,
      accessMode: effectiveScope,
    });

    return {
      overview,
      breakdowns: {
        project: projectBreakdown,
        user: userBreakdown
      },
      timeline: timelineData,
      performance: performanceMetrics,
      filters: statsFilters
    };
  };
};

export default getActivityStatisticsUsecase;


