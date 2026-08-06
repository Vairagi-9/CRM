const assignTaskUsecase = ({ taskModel, NotFoundError, AuthorizationError, validateTaskAssigneeUsecase, notifyTaskAssignmentUsecase, logger }: any) => {
  return async (id: string, assignToUserId: string, userId: string, userPermissions: string[]) => {
    const canAssign = userPermissions.includes('task:assign') || userPermissions.includes('task:manage') || userPermissions.includes('*');

    if (!canAssign) {
      logger.warn('Unauthorized task assignment attempt', { taskId: id, userId });
      throw new AuthorizationError('You do not have permission to assign tasks.');
    }

    const task = await taskModel.findById(id);

    if (!task) {
      logger.warn('Task not found for assignment', { taskId: id, userId });
      throw new NotFoundError('Task');
    }

    await validateTaskAssigneeUsecase(assignToUserId);

    const updatedTask = await taskModel.update(id, { assigned_to: assignToUserId });

    if (!updatedTask) {
      logger.warn('Task not found after assignment update', { taskId: id, userId });
      throw new NotFoundError('Task');
    }

    logger.info('Task assigned successfully', { taskId: id, assignedTo: assignToUserId, assignedBy: userId });

    await notifyTaskAssignmentUsecase({
      task: updatedTask,
      actorUserId: userId,
      assigneeUserId: assignToUserId,
      previousAssigneeUserId: task.assigned_to,
      trigger: task.assigned_to ? 'reassigned' : 'assigned',
    });

    return updatedTask;
  };
};

export default assignTaskUsecase;
