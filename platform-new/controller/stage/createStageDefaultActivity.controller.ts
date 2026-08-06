const createStageDefaultActivityController = ({
  createStageDefaultActivityUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("POST /stages/:id/default-activities - request", {
      stageId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const defaultActivities = await createStageDefaultActivityUsecase(id, req.body, user.id);

    return ApiResponseHandler.created(
      res,
      defaultActivities,
      "Stage default activity created successfully",
    );
  });
};

export default createStageDefaultActivityController;
