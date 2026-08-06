const getProjectAssigneesUsecase = ({
  projectModel,
  canReadProject,
  NotFoundError,
  AuthorizationError,
  logger,
}: any) => {
  return async (projectId: string, userId: string, userPermissions: string[]) => {
    const project = await projectModel.findById(projectId);

    if (!project) {
      logger.warn('Project not found for get assignees', { projectId, userId });
      throw new NotFoundError('Project');
    }

    if (!canReadProject({ project, userId, permissions: userPermissions })) {
      logger.warn('Unauthorized project assignees access attempt', { projectId, userId });
      throw new AuthorizationError('You do not have permission to view this project assignee list.');
    }

    logger.info('Project assignees fetched successfully', { projectId, userId, count: project.assigned_to?.length ?? 0 });
    return project.assigned_to ?? [];
  };
};

export default getProjectAssigneesUsecase;
