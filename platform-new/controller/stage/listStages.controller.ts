const listStagesController = ({
  listStagesUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("GET /stages - list stages request", {
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const stages = await listStagesUsecase();

    logger.info("GET /stages - stages returned", {
      userId: user.id,
      count: stages.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      stages,
      "Stages fetched successfully",
    );
  });
};

export default listStagesController;
