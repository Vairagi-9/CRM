const certificateAccessFactory = ({
  projectModel,
  canReadProject,
  NotFoundError,
  AuthorizationError,
  ValidationError,
}: any) => {
  return async (
    projectId: string,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    if (!projectId) {
      throw new ValidationError("Project ID is required");
    }

    // Reject client role from accessing certificates
    if (userRole === "client") {
      throw new AuthorizationError("Clients do not have permission to access certificates.");
    }

    const project = await projectModel.findById(projectId);
    if (!project) {
      throw new NotFoundError("Project");
    }

    if (!canReadProject({ project, userId, permissions: userPermissions })) {
      throw new AuthorizationError("You do not have permission to access this project certificate.");
    }

    return project;
  };
};

export default certificateAccessFactory;
