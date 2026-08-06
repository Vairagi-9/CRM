const trackTaskTimeUsecase = ({ taskModel, NotFoundError, AuthorizationError, logger }: any) => {
  return async (id: string, timeSpent: number, userId: string, userPermissions: string[]) => {
    const task = await taskModel.findById(id);

    if (!task) {
      logger.warn('Task not found for time tracking', { taskId: id, userId });
      throw new NotFoundError('Task');
    }

    const canTrackAll = userPermissions.includes('task:manage') || userPermissions.includes('*');
    const canTrackOwn = userPermissions.includes('task:track-time') || canTrackAll;

    if (!canTrackAll) {
      if (!canTrackOwn || (task.assigned_to !== userId && task.created_by !== userId)) {
        logger.warn('Unauthorized time tracking attempt', { taskId: id, userId });
        throw new AuthorizationError('You do not have permission to track time.');
      }
    }

    logger.info('Tracking time for task', { taskId: id, timeSpent, userId });
    return taskModel.updateTimeTracking(id, timeSpent);
  };
};

export default trackTaskTimeUsecase;
