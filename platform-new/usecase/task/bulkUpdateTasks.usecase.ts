const bulkUpdateTasksUsecase = ({ taskModel, updateTaskUsecase, logger }: any) => {
  return async (taskIds: string[], updates: any, userId: string, userPermissions: string[]) => {
    logger.info('Bulk update started', { count: taskIds.length, userId });

    const updated: string[] = [];
    const failed: string[] = [];

    const canUpdateAll = userPermissions.includes('task:update:all') || userPermissions.includes('task:manage') || userPermissions.includes('*');
    const canUpdateOwn = userPermissions.includes('task:update:own') || canUpdateAll;
    const canUpdateAssigned = userPermissions.includes('task:update:assigned') || canUpdateAll;

    for (const taskId of taskIds) {
      try {
        const task = await taskModel.findById(taskId);

        if (!task) {
          logger.warn('Task not found during bulk update', { taskId, userId });
          failed.push(taskId);
          continue;
        }

        if (!canUpdateAll) {
          const isAssignee = task.assigned_to === userId;
          const isCreator = task.created_by === userId;
          const canAccessAsCreator = isCreator && canUpdateOwn;
          const canAccessAsAssignee = isAssignee && canUpdateAssigned;

          if (!canAccessAsCreator && !canAccessAsAssignee) {
            logger.warn('Unauthorized bulk update for task', { taskId, userId });
            failed.push(taskId);
            continue;
          }

          if (canAccessAsAssignee && !canAccessAsCreator) {
            const hasNonStatusKey = Object.keys(updates).some((k) => k !== 'status');
            if (hasNonStatusKey) {
              logger.warn('Assignee attempted restricted bulk update', { taskId, userId });
              failed.push(taskId);
              continue;
            }
          }
        }

        await updateTaskUsecase(taskId, updates, userId, userPermissions, undefined);
        updated.push(taskId);
      } catch {
        logger.warn('Bulk update failed for task', { taskId, userId });
        failed.push(taskId);
      }
    }

    logger.info('Bulk update completed', { updated: updated.length, failed: failed.length, userId });
    return { updated: updated.length, failed };
  };
};

export default bulkUpdateTasksUsecase;
