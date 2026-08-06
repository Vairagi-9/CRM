const listSalesTargetSummaryController = ({
  listSalesTargetSummaryUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const paginationParams = getPaginationParams(req.query);
    const filters = {
      report_year: req.query.report_year,
      period_type: req.query.period_type,
      week_number:
        req.query.week_number === undefined ? undefined : Number(req.query.week_number),
      quarter_number:
        req.query.quarter_number === undefined ? undefined : Number(req.query.quarter_number),
      month_number:
        req.query.month_number === undefined ? undefined : Number(req.query.month_number),
      assigned_to_user_id: req.query.assigned_to_user_id,
      assigned_by_user_id: req.query.assigned_by_user_id,
      start_date_from: req.query.start_date_from,
      start_date_to: req.query.start_date_to,
      status: req.query.status,
      ...paginationParams,
      sortBy:
        paginationParams.sortBy === "createdAt"
          ? "created_at"
          : paginationParams.sortBy === "updatedAt"
            ? "updated_at"
            : paginationParams.sortBy,
    };

    const { targets, pagination } = await listSalesTargetSummaryUsecase(filters, req.currentUser);

    return ApiResponseHandler.success(
      res,
      targets,
      "Sales target summary fetched successfully",
      { pagination },
    );
  });
};

export default listSalesTargetSummaryController;
