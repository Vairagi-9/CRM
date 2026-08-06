const getProjectByIdUsecase = ({
  projectModel,
  canReadProject,
  NotFoundError,
  AuthorizationError,
  logger,
}: any) => {
  return async (
    id: string,
    userId: string,
    userPermissions: string[],
    userRole?: string,
  ) => {
    if ((userRole || "").toLowerCase() === "client") {
      logger.warn("Client access blocked for project detail endpoint", {
        projectId: id,
        userId,
      });
      throw new AuthorizationError(
        "You do not have permission to view project details.",
      );
    }

    const project = await projectModel.findById(id);

    if (!project) {
      logger.warn('Project not found', { projectId: id, userId });
      throw new NotFoundError('Project');
    }

    if (canReadProject({ project, userId, permissions: userPermissions })) {
      return project;
    }

    logger.warn('Unauthorized project access attempt', { projectId: id, userId });
    throw new AuthorizationError('You do not have permission to view this project.');
  };
};

export default getProjectByIdUsecase;
