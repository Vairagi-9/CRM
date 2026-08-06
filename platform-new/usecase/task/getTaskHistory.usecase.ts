const getTaskHistoryUsecase = ({ taskModel, NotFoundError, AuthorizationError, logger }: any) => {
  return async (id: string, userId: string, userPermissions: string[], userRole?: string) => {
    const task = await taskModel.findById(id);

    if (!task) {
      logger.warn('Task not found for history', { taskId: id, userId });
      throw new NotFoundError('Task');
    }

    const isSuperAdmin = userRole === 'super_admin';
    const canReadAll =
      userPermissions.includes('*') ||
      userPermissions.includes('task:read:all') ||
      userPermissions.includes('task:manage') ||
      isSuperAdmin;

    if (!canReadAll) {
      if (task.assigned_to !== userId && task.created_by !== userId) {
        logger.warn('Unauthorized task history access', { taskId: id, userId });
        throw new AuthorizationError('You do not have permission to view this task history.');
      }
    }

    const history = Array.isArray(task.change_in_stages) ? task.change_in_stages : [];

    logger.info('Task history fetched', { taskId: id, entries: history.length, userId });

    return {
      taskId: task.id,
      title: task.title,
      currentStatus: task.status,
      history,
    };
  };
};

export default getTaskHistoryUsecase;
