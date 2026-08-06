const listInventoryTypesController = ({ listOrderInventoryTypesUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    logger.info("GET /orders/inventory-types - list", { requestId: res.locals.requestId });
    const result = await listOrderInventoryTypesUsecase(req.query, user?.id, user?.permissions ?? []);
    return ApiResponseHandler.success(res, result.items, "Order inventory types fetched successfully", {
      pagination: result.pagination,
    });
  });
};

export default listInventoryTypesController;
