const deleteProjectUsecase = ({
  orderModel,
  projectModel,
  activityModel,
  canDeleteProjects,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (id: string, userId: string, userPermissions: string[]) => {
    const existing = await projectModel.findById(id);

    if (!existing) {
      logger.warn('Project not found for delete', { projectId: id, userId });
      throw new NotFoundError('Project');
    }

    if (!canDeleteProjects(userPermissions)) {
      throw new AuthorizationError('You do not have permission to delete this project.');
    }

    const hasOrders = await orderModel.hasOrdersByProjectId(id);
    if (hasOrders) {
      throw new ValidationError(
        'This project cannot be deleted because it already contains orders.',
      );
    }

    await projectModel.softDelete(id, userId);
    await activityModel.hardDeleteByProjectId(id);
    logger.info('Project deleted successfully', { projectId: id, userId });
  };
};

export default deleteProjectUsecase;
