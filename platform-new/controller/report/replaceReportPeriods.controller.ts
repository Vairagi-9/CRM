const replaceReportPeriodsController = ({
  replaceReportPeriodsUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("PUT /reports/targets/:id/periods - replace report periods request", {
      reportTargetId: req.params.id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const target = await replaceReportPeriodsUsecase(req.params.id, req.body, user);

    return ApiResponseHandler.success(
      res,
      target,
      "Report target periods updated successfully",
    );
  });
};

export default replaceReportPeriodsController;
