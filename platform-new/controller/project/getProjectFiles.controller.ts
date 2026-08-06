const getProjectFilesController = ({
  getProjectFilesUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("GET /projects/:id/files - request", {
      projectId: id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const files = await getProjectFilesUsecase(
      id,
      user.id,
      user.permissions,
      user.role,
    );

    logger.info("GET /projects/:id/files - files returned", {
      projectId: id,
      userId: user.id,
      count: files.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      files,
      "Project files fetched successfully",
    );
  });
};

export default getProjectFilesController;
