const updateStageController = ({
  updateStageUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("PATCH /stages/:id - update stage request", {
      stageId: id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const stage = await updateStageUsecase(id, req.body, user.id);

    logger.info("PATCH /stages/:id - stage updated", {
      stageId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, stage, "Stage updated successfully");
  });
};

export default updateStageController;
