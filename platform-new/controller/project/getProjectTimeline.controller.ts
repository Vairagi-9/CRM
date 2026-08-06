const getProjectTimelineController = ({
  getProjectTimelineUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("GET /projects/:id/timeline - project timeline request", {
      projectId: id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const timeline = await getProjectTimelineUsecase(
      id,
      user.id,
      user.permissions,
      user.role,
    );

    logger.info("GET /projects/:id/timeline - project timeline returned", {
      projectId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      timeline,
      "Project timeline fetched successfully",
    );
  });
};

export default getProjectTimelineController;
