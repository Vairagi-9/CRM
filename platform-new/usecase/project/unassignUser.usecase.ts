const unassignUserUsecase = ({
  canUnassignProjectUsers,
  projectModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (
    projectId: string,
    targetUserId: string,
    userId: string,
    userPermissions: string[],
  ) => {
    const existing = await projectModel.findById(projectId);

    if (!existing) {
      logger.warn('Project not found for unassign user', { projectId, userId, targetUserId });
      throw new NotFoundError('Project');
    }

    if (!canUnassignProjectUsers(userPermissions)) {
      throw new AuthorizationError(
        'You do not have permission to remove users from this project.',
      );
    }

    const isAssigned = Array.isArray(existing.assigned_to) && existing.assigned_to.some((assignedUser: any) => assignedUser?.id === targetUserId);

    if (!isAssigned) {
      throw new ValidationError('The selected user is not assigned to this project.');
    }

    const updated = await projectModel.unassignUser(projectId, targetUserId, userId);

    if (!updated) {
      logger.warn('Project not found after unassign user', { projectId, userId, targetUserId });
      throw new NotFoundError('Project');
    }

    logger.info('User unassigned from project successfully', { projectId, userId, targetUserId });
    return updated;
  };
};

export default unassignUserUsecase;
