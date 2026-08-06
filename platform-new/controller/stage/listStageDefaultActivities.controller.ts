const listStageDefaultActivitiesController = ({
  listStageDefaultActivitiesUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("GET /stages/:id/default-activities - request", {
      stageId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const defaultActivities = await listStageDefaultActivitiesUsecase(id, user.id);

    return ApiResponseHandler.success(
      res,
      defaultActivities,
      "Stage default activities fetched successfully",
    );
  });
};

export default listStageDefaultActivitiesController;
