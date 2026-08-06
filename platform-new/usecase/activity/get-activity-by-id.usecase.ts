const getActivityByIdUsecase = ({ activityModel, projectModel, NotFoundError, AuthorizationError, logger }: any) => {
  return async (activityId: string, userId: string, userPermissions: string[]) => {
    logger.info('Getting activity by ID', { userId, activityId, permissions: userPermissions });

    // Get activity details first
    const activity = await activityModel.findById(activityId);
    if (!activity) {
      throw new NotFoundError('Activity not found or has been deleted');
    }

    const isSuperAdmin = userPermissions.includes('*');

    // Enhanced permission checking
    const canReadAll = userPermissions.includes('activity:read:all') || 
                      userPermissions.includes('activity:manage') || 
                      isSuperAdmin;

    const canReadOwn = userPermissions.includes('activity:read:own');

    // Check if user has any read permission
    if (!canReadAll && !canReadOwn) {
      logger.warn('User lacks any activity read permission', { 
        userId, 
        activityId, 
        permissions: userPermissions 
      });
      throw new AuthorizationError('You do not have permission to view activities');
    }

    // If user doesn't have read:all permission, check if they created the activity
    if (!canReadAll) {
      const isCreator = activity.created_by === userId;
      
      // Check if user can access this specific activity
      const canAccessThisActivity = 
        (canReadOwn && isCreator);
      
      if (!canAccessThisActivity) {
        logger.warn('User not authorized to view this specific activity', { 
          userId, 
          activityId, 
          createdBy: activity.created_by,
          isCreator,
          canReadOwn
        });
        throw new AuthorizationError('You can only view activities created by you');
      }
    }

    // Get project details to verify user has access to the project
    const project = await projectModel.findById(activity.project_id);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const isAssignedToProject = Array.isArray(project.assigned_to)
      ? project.assigned_to.some((assignedUser: any) => {
          if (typeof assignedUser === 'string' || typeof assignedUser === 'number') {
            return String(assignedUser) === String(userId);
          }
          return String(assignedUser?.id ?? '') === String(userId);
        })
      : false;
    const isProjectCreator = String(project.created_by) === String(userId);

    // Project access check applies to ALL users unless they have full project access.
    // activity:read:all means "can read all activities within accessible projects",
    // NOT "can read activities from any project regardless of project permissions".
    const hasFullProjectAccess =
      isSuperAdmin ||
      userPermissions.includes('project:read:all');

    if (!hasFullProjectAccess && !isAssignedToProject && !isProjectCreator) {
      logger.warn('User does not have access to this activity project', {
        userId,
        activityId,
        projectId: activity.project_id,
        isAssignedToProject,
        isProjectCreator,
        hasActivityReadAll: canReadAll,
      });
      throw new AuthorizationError('You do not have access to the project containing this activity');
    }

    // Get additional activity details
    const [comments] = await Promise.all([
      activityModel.getActivityComments(activityId),
    ]);

    logger.info('Activity retrieved successfully', {
      activityId: activity.id,
      userId,
      activityName: activity.name,
      isCreator: activity.created_by === userId,
      hasComments: comments.length > 0,

    });

    return {
      ...activity,
      comments,
      permissions: {
        canUpdate: userPermissions.includes('activity:manage') ||
                  isSuperAdmin ||
                  userPermissions.includes('activity:update:all') ||
                  (userPermissions.includes('activity:update:own') && activity.created_by === userId),
        canDelete: userPermissions.includes('activity:delete:all') || 
                  (userPermissions.includes('activity:delete:own') && activity.created_by === userId) ||
                  userPermissions.includes('activity:manage') ||
                  isSuperAdmin
      }
    };
  };
};

export default getActivityByIdUsecase;

