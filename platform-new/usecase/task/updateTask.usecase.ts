const ASSIGNED_UPDATE_KEYS = ['start_date', 'end_date', 'files', 'status', 'reopen_reason'];
const formatStatusLabel = (value: unknown) =>
  String(value ?? 'updated')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

const getCompletionDurationSeconds = (task: any, completedAt?: string) => {
  const history = Array.isArray(task.change_in_stages) ? task.change_in_stages : [];
  const completedHistoryAt =
    [...history].reverse().find((entry: any) => entry?.to === 'completed' && entry?.changedAt)?.changedAt;
  const effectiveCompletedAt = completedAt ?? completedHistoryAt ?? task.end_date ?? task.updated_at;

  let activeSeconds = 0;
  let activeSince: number | null = null;

  for (const entry of history) {
    if (!entry?.changedAt) continue;

    const changedAtMs = new Date(entry.changedAt).getTime();
    if (Number.isNaN(changedAtMs)) continue;

    if (entry.to === 'inprogress') {
      activeSince = changedAtMs;
    }

    if (entry.from === 'inprogress' && activeSince != null) {
      activeSeconds += Math.max(0, Math.round((changedAtMs - activeSince) / 1000));
      activeSince = null;
    }
  }

  if (activeSince != null) {
    const endedAtMs = new Date(effectiveCompletedAt).getTime();
    if (!Number.isNaN(endedAtMs)) {
      activeSeconds += Math.max(0, Math.round((endedAtMs - activeSince) / 1000));
    }
  }

  if (activeSeconds > 0) {
    return activeSeconds;
  }

  const firstTrackedAt =
    history.find((entry: any) => entry?.changedAt)?.changedAt ??
    task.created_at;
  const fallbackStart = task.start_date ?? firstTrackedAt ?? task.created_at;
  const fallbackCompletedAt = effectiveCompletedAt;
  const startedAt = new Date(fallbackStart).getTime();
  const endedAt = new Date(fallbackCompletedAt).getTime();

  if (Number.isNaN(startedAt) || Number.isNaN(endedAt)) {
    return undefined;
  }

  return Math.max(0, Math.round((endedAt - startedAt) / 1000));
};

const updateTaskUsecase = ({
  taskModel,
  projectModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  validateTaskAssigneeUsecase,
  notifyTaskAssignmentUsecase,
  notifyTaskCompletionUsecase,
  notifyTaskEventUsecase,
  logger,
}: any) => {
  return async (
    id: string,
    data: any,
    userId: string,
    userPermissions: string[],
    userRole?: string,
  ) => {
    const task = await taskModel.findById(id);

    if (!task) {
      logger.warn('Task not found for update', { taskId: id, userId });
      throw new NotFoundError('Task');
    }

    const isSuperAdmin = userRole === 'super_admin';
    const canUpdateAll = isSuperAdmin || userPermissions.includes('task:update:all') || userPermissions.includes('task:manage') || userPermissions.includes('*');
    const canUpdateOwn = userPermissions.includes('task:update:own') || canUpdateAll;
    const canUpdateAssigned = userPermissions.includes('task:update:assigned') || canUpdateAll;

    let allowed = false;
    let isProjectAssignee = false;
    const isAssignee = task.assigned_to === userId;
    const isCreator = task.created_by === userId;

    const canAccessAsCreator = isCreator && canUpdateOwn;
    const canAccessAsAssignee = isAssignee && canUpdateAssigned;

    if (canUpdateAll) {
      allowed = true;
    } else if (canAccessAsCreator || canAccessAsAssignee) {
      allowed = true;
    } else {
      if (task.project_id) {
        const project = await projectModel.findById(task.project_id);
        const projectAssignees = project?.assigned_to ? project.assigned_to.map((u: any) => u.id) : [];
        if (projectAssignees.includes(userId)) {
          isProjectAssignee = true;
          allowed = true;
        }
      }
    }

    if (!allowed) {
      logger.warn('Unauthorized task update attempt', { taskId: id, userId });
      throw new AuthorizationError('You do not have permission to update this task.');
    }

    if ((canAccessAsAssignee || isProjectAssignee) && !canAccessAsCreator && !canUpdateAll) {
      const disallowed = Object.keys(data).filter((k) => data[k] !== undefined && !ASSIGNED_UPDATE_KEYS.includes(k));
      if (disallowed.length) {
        logger.warn('Assignee/Project assignee attempted to update restricted fields', { taskId: id, userId, disallowed });
        throw new AuthorizationError('You can only update start date, end date, status, and files.');
      }
    }

    const effectiveStartDate = data.start_date ?? task.start_date;
    const effectiveEndDate = data.end_date ?? task.end_date;
    if (effectiveStartDate && effectiveEndDate) {
      if (new Date(effectiveEndDate) < new Date(effectiveStartDate)) {
        throw new ValidationError('End date cannot be before start date');
      }
    }

    const effectiveAssignee = data.assigned_to !== undefined ? data.assigned_to : task.assigned_to;
    const effectiveStatus = data.status !== undefined ? data.status : task.status;

    if (effectiveAssignee && effectiveStatus === 'cancelled') {
      if (!canUpdateAll && !canAccessAsCreator) {
        throw new ValidationError('An assigned task cannot be cancelled.');
      }
    }

    if (data.estimated_time != null) {
      const effectiveStart = data.start_date ?? task.start_date;
      const effectiveEnd = data.end_date ?? task.end_date;
      const estimatedTime = Number(data.estimated_time);
      if (Number.isFinite(estimatedTime) && effectiveStart && effectiveEnd) {
        const durationHours = (new Date(effectiveEnd).getTime() - new Date(effectiveStart).getTime()) / 3_600_000;
        if (durationHours >= 0 && estimatedTime > durationHours) {
          throw new ValidationError('Estimated time cannot exceed the time between start and end date.');
        }
      }
    }

    if (data.assigned_to !== undefined) {
      await validateTaskAssigneeUsecase(data.assigned_to);
    }

    delete data.completed_in;

    if (data.status && data.status !== task.status) {
      logger.info('Task status changing', { taskId: id, from: task.status, to: data.status, userId });

      const history = Array.isArray(task.change_in_stages) ? task.change_in_stages : [];
      const changedAt = new Date().toISOString();

      data.change_in_stages = [
        ...history,
        {
          from: task.status,
          to: data.status,
          changedAt,
          changedBy: userId,
          ...(data.reopen_reason ? { reason: data.reopen_reason } : {}),
        },
      ];

      delete data.reopen_reason;

      if (data.status === 'completed') {
        const durationSeconds = getCompletionDurationSeconds(task, changedAt);

        if (durationSeconds != null) {
          data.completed_in = durationSeconds;
        }

        data.end_date = data.end_date ?? changedAt;
      }
    }

    const updated = await taskModel.update(id, data);

    if (!updated) {
      logger.warn('Task not found after update', { taskId: id, userId });
      throw new NotFoundError('Task');
    }

    logger.info('Task updated successfully', { taskId: id, userId });

    const notifyInterestedUsers = async ({
      type,
      title,
      body,
      extraData,
    }: {
      type: string;
      title: string;
      body: string;
      extraData?: Record<string, unknown>;
    }) => {
      const recipients = Array.from(
        new Set(
          [task.created_by, updated.assigned_to]
            .map((value) => (typeof value === 'string' ? value.trim() : ''))
            .filter(Boolean),
        ),
      );

      await Promise.all(
        recipients.map((recipientUserId) =>
          notifyTaskEventUsecase({
            task: updated,
            actorUserId: userId,
            recipientUserId,
            type,
            title,
            body,
            extraData,
          }),
        ),
      );
    };

    if (
      data.assigned_to !== undefined &&
      String(data.assigned_to ?? '') !== String(task.assigned_to ?? '')
    ) {
      await notifyTaskAssignmentUsecase({
        task: updated,
        actorUserId: userId,
        assigneeUserId: updated.assigned_to,
        previousAssigneeUserId: task.assigned_to,
        trigger: task.assigned_to ? 'reassigned' : 'assigned',
      });
    }

    if (
      data.status !== undefined &&
      String(data.status) !== String(task.status) &&
      data.status === 'cancelled'
    ) {
      await notifyInterestedUsers({
        type: 'task_cancelled',
        title: 'Task Cancelled',
        body: `{actorName} changed "{taskTitle}" to ${formatStatusLabel(updated.status ?? data.status)}.`,
        extraData: {
          previousStatus: task.status,
          nextStatus: updated.status ?? data.status,
        },
      });
    }

    if (
      data.due_date !== undefined &&
      String(data.due_date ?? '') !== String(task.due_date ?? '')
    ) {
      await notifyInterestedUsers({
        type: 'task_due_date_updated',
        title: 'Task Due Date Updated',
        body: '{actorName} updated the due date for "{taskTitle}".',
        extraData: {
          previousDueDate: task.due_date ?? null,
          nextDueDate: updated.due_date ?? data.due_date ?? null,
        },
      });
    }

    if (data.status === 'completed' && task.status !== 'completed') {
      await notifyTaskCompletionUsecase({
        task: updated,
        actorUserId: userId,
        recipientUserId: task.created_by,
      });
    }

    return updated;
  };
};

export default updateTaskUsecase;
