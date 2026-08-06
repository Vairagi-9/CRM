const updateStageDefaultActivityController = ({
  updateStageDefaultActivityUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id, templateId } = req.params;

    logger.info("PUT /stages/:id/default-activities/:templateId - request", {
      stageId: id,
      templateId,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const defaultActivities = await updateStageDefaultActivityUsecase(
      id,
      templateId,
      req.body,
      user.id,
    );

    return ApiResponseHandler.success(
      res,
      defaultActivities,
      "Stage default activity updated successfully",
    );
  });
};

export default updateStageDefaultActivityController;
