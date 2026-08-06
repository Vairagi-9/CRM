const getSalesTargetInvoicesController = ({
  getSalesTargetInvoicesUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const paginationParams = getPaginationParams(req.query);
    const result = await getSalesTargetInvoicesUsecase(
      req.params.id,
      {
        page: paginationParams.page,
        limit: paginationParams.limit,
      },
      req.currentUser,
    );

    return ApiResponseHandler.success(
      res,
      {
        target: result.target,
        invoices: result.invoices,
      },
      "Sales target invoices fetched successfully",
      {
        pagination: result.pagination,
      },
    );
  });
};

export default getSalesTargetInvoicesController;
