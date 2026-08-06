const getSalesTargetOrdersController = ({
  getSalesTargetOrdersUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const paginationParams = getPaginationParams(req.query);
    const result = await getSalesTargetOrdersUsecase(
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
        orders: result.orders,
      },
      "Sales target orders fetched successfully",
      {
        pagination: result.pagination,
      },
    );
  });
};

export default getSalesTargetOrdersController;
