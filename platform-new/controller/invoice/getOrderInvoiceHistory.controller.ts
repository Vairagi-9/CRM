const getOrderInvoiceHistoryController = ({
  getOrderInvoiceHistoryUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const summary = await getOrderInvoiceHistoryUsecase(
      {
        project_id: req.query.project_id,
        order_id: req.query.order_id,
        exclude_invoice_id: req.query.exclude_invoice_id,
      },
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    return ApiResponseHandler.success(
      res,
      summary,
      "Order invoice history fetched successfully",
    );
  });
};

export default getOrderInvoiceHistoryController;
