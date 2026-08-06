const getProjectByIdController = ({
  getProjectByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("GET /projects/:id - get project request", {
      projectId: id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const project = await getProjectByIdUsecase(
      id,
      user.id,
      user.permissions,
      user.role,
    );

    logger.info("GET /projects/:id - project returned", {
      projectId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });
    const clientProject = {
      ...project,
      stage_ids: Array.isArray(project.stage_ids)
        ? project.stage_ids.map((s: any) => (s && typeof s === 'object' && 'stage_id' in s ? s.stage_id : String(s)))
        : [],
    };
    return ApiResponseHandler.success(
      res,
      clientProject,
      "Project fetched successfully",
    );
  });
};

export default getProjectByIdController;
