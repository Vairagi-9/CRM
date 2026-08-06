const assignUsersUsecase = ({
  canAssignProjectUsers,
  projectModel,
  sendNotificationsUsecase,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (
    projectId: string,
    userIds: string[],
    userId: string,
    userPermissions: string[],
  ) => {
    const existing = await projectModel.findById(projectId);

    if (!existing) {
      logger.warn('Project not found for assign users', { projectId, userId });
      throw new NotFoundError('Project');
    }

    if (!canAssignProjectUsers(userPermissions)) {
      throw new AuthorizationError(
        'You do not have permission to assign users to this project.',
      );
    }

    const assignedUsers = Array.isArray(existing.assigned_to) ? existing.assigned_to : [];
    const alreadyAssigned = userIds.every((targetUserId) =>
      assignedUsers.some((assignedUser: any) => assignedUser?.id === targetUserId)
    );

    if (alreadyAssigned) {
      throw new ValidationError(
        'All selected users are already assigned to this project.',
      );
    }

    const existingAssignedUserIds = new Set(
      assignedUsers
        .map((assignedUser: any) => assignedUser?.id)
        .filter(Boolean),
    );
    const newlyAssignedUserIds = userIds.filter(
      (targetUserId) => !existingAssignedUserIds.has(targetUserId),
    );

    const updated = await projectModel.assignUsers(projectId, userIds, userId);

    if (!updated) {
      logger.warn('Project not found after assign users', { projectId, userId });
      throw new NotFoundError('Project');
    }

    logger.info('Users assigned to project successfully', { projectId, userId, count: userIds.length });

    await sendNotificationsUsecase({
      userIds: [...new Set([updated.created_by, ...newlyAssignedUserIds].filter(Boolean))],
      title: "Project Assignment Updated",
      body: `Users were assigned to project ${updated.name}.`,
      data: {
        type: "project_assigned",
        projectId: updated.id,
      },
      excludeUserId: userId,
    });

    return updated;
  };
};

export default assignUsersUsecase;
