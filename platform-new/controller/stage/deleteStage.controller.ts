const deleteStageController = ({
  deleteStageUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("DELETE /stages/:id - delete stage request", {
      stageId: id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    await deleteStageUsecase(id, user.id);

    logger.info("DELETE /stages/:id - stage deleted", {
      stageId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      undefined,
      "Stage deleted successfully",
    );
  });
};

export default deleteStageController;
