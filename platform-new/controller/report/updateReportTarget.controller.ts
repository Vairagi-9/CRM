const updateReportTargetController = ({
  updateReportTargetUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("PATCH /reports/targets/:id - update report target request", {
      reportTargetId: req.params.id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const target = await updateReportTargetUsecase(req.params.id, req.body, user);

    return ApiResponseHandler.success(
      res,
      target,
      "Report target updated successfully",
    );
  });
};

export default updateReportTargetController;
