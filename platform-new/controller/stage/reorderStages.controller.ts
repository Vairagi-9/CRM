const reorderStagesController = ({
  reorderStagesUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("PATCH /stages/reorder - reorder stages request", {
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const stages = await reorderStagesUsecase(req.body.stage_ids, user.id);

    logger.info("PATCH /stages/reorder - stages reordered", {
      userId: user.id,
      count: stages.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      stages,
      "Stages reordered successfully",
    );
  });
};

export default reorderStagesController;
