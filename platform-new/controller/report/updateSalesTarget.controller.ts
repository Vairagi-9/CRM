const updateSalesTargetController = ({
  updateSalesTargetUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("PATCH /reports/sales/targets/:id - update sales target request", {
      reportTargetId: req.params.id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const target = await updateSalesTargetUsecase(req.params.id, req.body, user);

    return ApiResponseHandler.success(
      res,
      target,
      "Sales target updated successfully",
    );
  });
};

export default updateSalesTargetController;
