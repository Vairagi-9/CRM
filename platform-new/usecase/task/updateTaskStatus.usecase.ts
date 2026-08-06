const TERMINAL_STATUSES = ['completed'];
const ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  todo: ['inprogress', 'cancelled'],
  inprogress: ['pause', 'completed', 'cancelled'],
  pause: ['inprogress', 'cancelled'],
  completed: ['todo', 'inprogress'],
  cancelled: ['todo', 'inprogress'],
};

const updateTaskStatusUsecase = ({ taskModel, NotFoundError, AuthorizationError, ValidationError, updateTaskUsecase, logger }: any) => {
  return async (
    id: string,
    status: string,
    userId: string,
    userPermissions: string[],
    userRole?: string,
    reopen_reason?: string,
  ) => {
    const task = await taskModel.findById(id);

    if (!task) {
      logger.warn('Task not found for status update', { taskId: id, userId });
      throw new NotFoundError('Task');
    }

    const isSuperAdmin = userRole === 'super_admin';
    const canUpdateAll = isSuperAdmin || userPermissions.includes('task:update:all') || userPermissions.includes('task:manage') || userPermissions.includes('*');
    const canUpdateOwn = userPermissions.includes('task:update:own') || canUpdateAll;
    const canUpdateAssigned = userPermissions.includes('task:update:assigned') || canUpdateAll;
    const isCreator = task.created_by === userId;
    const isAssignee = task.assigned_to === userId;

    // Special handling for cancel operations vs other status changes
    const isCancelOperation = status === 'cancelled';

    if (isCancelOperation) {
      // For CANCEL operations:
      // - Super admin can always cancel
      // - Creator can ALWAYS cancel (even if assigned to someone else)
      // - Assignee can cancel (if they have task:update:assigned permission)
      if (!canUpdateAll) {
        const canCancelAsCreator = isCreator && canUpdateOwn;
        const canCancelAsAssignee = isAssignee && canUpdateAssigned;

        if (!canCancelAsCreator && !canCancelAsAssignee) {
          logger.warn('Unauthorized task cancel attempt', { taskId: id, userId, isCreator, isAssignee, canUpdateOwn, canUpdateAssigned });
          throw new AuthorizationError('You do not have permission to cancel this task.');
        }
      }
    } else {
      // For OTHER status changes:
      // - Super admin can always change status
      // - Creator can change their own tasks
      // - Assignee can change tasks assigned to them
      if (!canUpdateAll) {
        const canAccessAsCreator = isCreator && canUpdateOwn;
        const canAccessAsAssignee = isAssignee && canUpdateAssigned;

        if (!canAccessAsCreator && !canAccessAsAssignee) {
          logger.warn('Unauthorized task status update attempt', { taskId: id, userId, isCreator, isAssignee, canUpdateOwn, canUpdateAssigned });
          throw new AuthorizationError('You do not have permission to update this task status.');
        }
      }
    }

    if (task.status === 'completed' || task.status === 'cancelled') {
      // Reopen logic:
      // - If the task is assigned:
      //   * completed: only assignee can reopen
      //   * cancelled: assignee or creator can reopen
      // - If the task is unassigned: only creator can reopen
      const hasAssignee = Boolean(task.assigned_to);

      let canReopen = false;

      if (!canUpdateAll) {
        canReopen = isCreator && canUpdateOwn;
        if (!canReopen) {
          logger.warn('Unauthorized task reopen attempt (only creator can reopen)', { taskId: id, userId, taskCreator: task.created_by });
          throw new AuthorizationError('Only the task creator can reopen this task.');
        }
      }

      if (!reopen_reason || !reopen_reason.trim()) {
        throw new ValidationError('A reason must be provided when reopening a task.');
      }
    } else if (TERMINAL_STATUSES.includes(task.status)) {
      logger.warn('Attempt to update terminal task status', { taskId: id, currentStatus: task.status, userId });
      throw new ValidationError(`Cannot update status of a ${task.status} task.`);
    }

    const allowedNextStatuses = ALLOWED_STATUS_TRANSITIONS[task.status] ?? [];
    if (!allowedNextStatuses.includes(status)) {
      logger.warn('Invalid task status transition', { taskId: id, from: task.status, to: status, userId });
      throw new ValidationError(`Cannot move task from ${task.status} to ${status}.`);
    }

    // Log when creator cancels assigned task (special permission case)
    if (isCancelOperation && isCreator && task.assigned_to) {
      logger.info('Task cancelled by creator (assigned task)', { taskId: id, userId, assignedTo: task.assigned_to, status: task.status });
    } else {
      logger.info('Updating task status', { taskId: id, from: task.status, to: status, userId });
    }
    
    return updateTaskUsecase(id, { status, reopen_reason }, userId, userPermissions, userRole);
  };
};

export default updateTaskStatusUsecase;
