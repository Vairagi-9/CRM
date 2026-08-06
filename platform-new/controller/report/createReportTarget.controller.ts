const createReportTargetController = ({
  createReportTargetUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("POST /reports/targets - create report target request", {
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const target = await createReportTargetUsecase(req.body, user);

    return ApiResponseHandler.created(
      res,
      target,
      "Report target created successfully",
    );
  });
};

export default createReportTargetController;
