const getDashboardSummaryControllerFactory = ({
  getDashboardSummaryUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const filters = {
      project_id: req.query.project_id as string | undefined,
      report_target_id: req.query.report_target_id as string | undefined,
      date_from: req.query.date_from as string | undefined,
      date_to: req.query.date_to as string | undefined,
    };

    logger.info("GET /dashboard - request", {
      userId: user.id,
      role: user.role,
      department: user.department ?? null,
      filters,
      requestId: res.locals.requestId,
    });

    const dashboard = await getDashboardSummaryUsecase(filters, user);

    logger.info("GET /dashboard - success", {
      userId: user.id,
      sections: dashboard.sections,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      dashboard,
      "Dashboard fetched successfully",
    );
  });
};

export default getDashboardSummaryControllerFactory;
