const getProjectProgressController = ({
  getProjectProgressUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("GET /projects/:id/progress - project progress request", {
      projectId: id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const progress = await getProjectProgressUsecase(
      id,
      user.id,
      user.permissions,
      user.role,
    );

    logger.info("GET /projects/:id/progress - project progress returned", {
      projectId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      progress,
      "Project progress fetched successfully",
    );
  });
};

export default getProjectProgressController;
