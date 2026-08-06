const deleteStageDefaultActivityController = ({
  deleteStageDefaultActivityUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id, templateId } = req.params;

    logger.info("DELETE /stages/:id/default-activities/:templateId - request", {
      stageId: id,
      templateId,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const defaultActivities = await deleteStageDefaultActivityUsecase(id, templateId, user.id);

    return ApiResponseHandler.success(
      res,
      defaultActivities,
      "Stage default activity deleted successfully",
    );
  });
};

export default deleteStageDefaultActivityController;
