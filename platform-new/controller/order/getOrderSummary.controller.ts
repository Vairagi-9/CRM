const getOrderSummaryController = ({
  getOrderSummaryUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const filters = {
      company_id: req.query.company_id,
      company_name: req.query.company_name,
      project_id: req.query.project_id,
      project_name: req.query.project_name,
      sales_person_name: req.query.sales_person_name,
      status: req.query.status,
      po_number: req.query.po_number,
      so_code: req.query.so_code,
      docket_number: req.query.docket_number,
      has_expected_dispatch_date: req.query.has_expected_dispatch_date,
      has_actual_dispatch_date: req.query.has_actual_dispatch_date,
      search: req.query.search,
      order_date_from: req.query.order_date_from,
      order_date_to: req.query.order_date_to,
      expected_dispatch_date_from: req.query.expected_dispatch_date_from,
      expected_dispatch_date_to: req.query.expected_dispatch_date_to,
      actual_dispatch_date_from: req.query.actual_dispatch_date_from,
      actual_dispatch_date_to: req.query.actual_dispatch_date_to,
    };

    logger.info("GET /orders/summary - order summary request", {
      userId: user.id,
      role: user.role,
      query: req.query,
      requestId: res.locals.requestId,
    });

    const summary = await getOrderSummaryUsecase(filters, user.id, user.permissions);

    logger.info("GET /orders/summary - order summary returned", {
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, summary, "Order summary fetched successfully");
  });
};

export default getOrderSummaryController;
