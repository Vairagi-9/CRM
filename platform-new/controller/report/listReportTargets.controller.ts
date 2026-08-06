const listReportTargetsController = ({
  listReportTargetsUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const paginationParams = getPaginationParams(req.query);
    const filters = {
      search: req.query.search,
      report_name: req.query.report_name,
      report_year: req.query.report_year,
      is_active:
        req.query.is_active === undefined
          ? undefined
          : String(req.query.is_active) === "true",
      ...paginationParams,
      sortBy:
        paginationParams.sortBy === "createdAt"
          ? "created_at"
          : paginationParams.sortBy === "updatedAt"
            ? "updated_at"
            : paginationParams.sortBy,
    };

    logger.info("GET /reports/targets - list report targets request", {
      filters,
      requestId: res.locals.requestId,
    });

    const { targets, pagination } = await listReportTargetsUsecase(filters);

    return ApiResponseHandler.success(
      res,
      targets,
      "Report targets fetched successfully",
      { pagination },
    );
  });
};

export default listReportTargetsController;
