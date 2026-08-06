const createStageController = ({
  createStageUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("POST /stages - create stage request", {
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const stage = await createStageUsecase(req.body, user.id);

    logger.info("POST /stages - stage created", {
      stageId: stage?.id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.created(res, stage, "Stage created successfully");
  });
};

export default createStageController;
