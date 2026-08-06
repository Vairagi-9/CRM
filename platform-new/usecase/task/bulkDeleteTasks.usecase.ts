const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const bulkDeleteTasksUsecase = ({ taskModel, logger }: any) => {
  return async (taskIds: unknown[], userId: string, userPermissions: string[]) => {
    const requestedIds = Array.isArray(taskIds) ? taskIds : [];
    logger.info('Bulk delete started', { count: requestedIds.length, userId });

    const deleted: string[] = [];
    const failed: { id: string; reason: string }[] = [];
    const processedIds = new Set<string>();

    const canDeleteAll = userPermissions.includes('task:delete') || userPermissions.includes('task:manage') || userPermissions.includes('*');

    for (const rawTaskId of requestedIds) {
      const taskId = typeof rawTaskId === 'string' ? rawTaskId.trim() : '';

      if (!taskId) {
        failed.push({ id: String(rawTaskId ?? ''), reason: 'Missing task ID' });
        continue;
      }

      if (!UUID_REGEX.test(taskId)) {
        failed.push({ id: taskId, reason: 'Invalid task ID format' });
        continue;
      }

      if (processedIds.has(taskId)) {
        failed.push({ id: taskId, reason: 'Duplicate task ID' });
        continue;
      }

      processedIds.add(taskId);

      try {
        const task = await taskModel.findById(taskId);

        if (!task) {
          logger.warn('Task not found during bulk delete', { taskId, userId });
          failed.push({ id: taskId, reason: 'Task not found' });
          continue;
        }

        if (!canDeleteAll && task.created_by !== userId) {
          logger.warn('Unauthorized bulk delete attempt', { taskId, userId });
          failed.push({ id: taskId, reason: 'Unauthorized' });
          continue;
        }

        await taskModel.deleteById(taskId);
        deleted.push(taskId);
      } catch (error: any) {
        logger.error('Unexpected error during bulk delete', { taskId, userId, error: error.message });
        failed.push({ id: taskId, reason: 'Internal error' });
      }
    }

    logger.info('Bulk delete completed', { deleted: deleted.length, failed: failed.length, userId });
    return { deleted: deleted.length, deletedIds: deleted, failed };
  };
};

export default bulkDeleteTasksUsecase;
