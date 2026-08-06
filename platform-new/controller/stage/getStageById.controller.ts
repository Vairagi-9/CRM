const getStageByIdController = ({
  getStageByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("GET /stages/:id - get stage request", {
      stageId: id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const stage = await getStageByIdUsecase(id);

    logger.info("GET /stages/:id - stage returned", {
      stageId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, stage, "Stage fetched successfully");
  });
};

export default getStageByIdController;
