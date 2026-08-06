const getTaskByIdUsecase = ({ taskModel, projectModel, NotFoundError, AuthorizationError, logger }: any) => {
  return async (id: string, userId: string, userPermissions: string[], userRole?: string) => {
    const task = await taskModel.findById(id);

    if (!task) {
      logger.warn('Task not found', { taskId: id, userId });
      throw new NotFoundError('Task');
    }

    const isSuperAdmin = userRole === 'super_admin';
    const hasFullAccess =
      userPermissions.includes('*') ||
      userPermissions.includes('task:manage') ||
      isSuperAdmin;

    const canReadAll =
      userPermissions.includes('task:read:all') ||
      hasFullAccess;

    const canReadAssigned =
      userPermissions.includes('task:read:assigned') ||
      canReadAll;

    let allowed = false;

    if (hasFullAccess) {
      allowed = true;
    } else if (canReadAssigned && (task.assigned_to === userId || task.created_by === userId)) {
      allowed = true;
    } else if (canReadAll) {
      if (task.project_id) {
        const project = await projectModel.findById(task.project_id);
        const projectAssignees = project?.assigned_to ? project.assigned_to.map((u: any) => u.id) : [];
        if (projectAssignees.includes(userId)) {
          allowed = true;
        }
      } else {
        allowed = true;
      }
    }

    if (!allowed) {
      logger.warn('Unauthorized task view attempt', { taskId: id, userId });
      throw new AuthorizationError('You do not have permission to view this task.');
    }

    logger.info('Task fetched', { taskId: id, userId });
    return task;
  };
};

export default getTaskByIdUsecase;
