const createTaskUsecase = ({ taskModel, ValidationError, AuthorizationError, validateTaskAssigneeUsecase, notifyTaskAssignmentUsecase, logger }: any) => {
  return async (data: any, userId: string, userPermissions: string[]) => {
    logger.info('Creating task', { userId, title: data.title });

    const hasPermission = (permission: string) =>
      userPermissions.includes(permission) ||
      userPermissions.includes('*');
    const canCreate =
      hasPermission('task:create') ||
      hasPermission('task:manage');

    if (!canCreate) {
      throw new AuthorizationError('You do not have permission to create tasks.');
    }

    if (data.start_date && data.end_date) {
      if (new Date(data.end_date) < new Date(data.start_date)) {
        throw new ValidationError('End date cannot be before start date');
      }
    }

    if (data.estimated_time != null && data.start_date && data.end_date) {
      const estimatedTime = Number(data.estimated_time);
      if (Number.isFinite(estimatedTime)) {
        const durationHours = (new Date(data.end_date).getTime() - new Date(data.start_date).getTime()) / 3_600_000;
        if (durationHours >= 0 && estimatedTime > durationHours) {
          throw new ValidationError('Estimated time cannot exceed the time between start and end date.');
        }
      }
    }

    const contactIds = Array.isArray(data.contact_ids)
      ? Array.from(
          new Set(
            data.contact_ids
              .filter((contactId: unknown) => typeof contactId === 'string' && contactId.trim())
              .map((contactId: string) => contactId.trim()),
          ),
        )
      : [];

    const isContactAssignmentRequested = contactIds.length > 0;
    const canAssignContacts =
      hasPermission('contact:assign') ||
      hasPermission('contact:manage');

    if (isContactAssignmentRequested && !canAssignContacts) {
      logger.warn('Unauthorized contact assignment attempt during task creation', {
        userId,
        contactCount: contactIds.length,
      });
      throw new AuthorizationError('You do not have permission to assign contacts.');
    }

    const canAssign = hasPermission('task:assign') || hasPermission('task:manage');
    const canCreateForOthers = canAssign;

    let assignedTo = data.assigned_to;

    if (!canCreateForOthers) {
      if (assignedTo && assignedTo !== userId) {
        logger.warn('Unauthorized task creation for another user', { userId, assignedTo });
        throw new AuthorizationError('Users can only create tasks for themselves.');
      }
      assignedTo = assignedTo ?? userId;
    }
    assignedTo = assignedTo ?? userId;

    await validateTaskAssigneeUsecase(assignedTo);

    data.status = 'todo';

    const initialStage = {
      from: 'todo',
      to: 'todo',
      changedAt: new Date().toISOString(),
      changedBy: userId,
    };

    const task = await taskModel.create({
      ...data,
      contact_ids: contactIds,
      assigned_to: assignedTo,
      change_in_stages: [initialStage],
      createdBy: userId,
    });

    logger.info('Task created successfully', { taskId: task?.id, userId });

    await notifyTaskAssignmentUsecase({
      task,
      actorUserId: userId,
      assigneeUserId: assignedTo,
      trigger: 'created',
    });

    return task;
  };
};

export default createTaskUsecase;
