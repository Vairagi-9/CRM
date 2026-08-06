const listInventoryController = ({ listOrderInventoryUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info("GET /orders/inventory - list inventory request", { search: req.query.search, requestId: res.locals.requestId });

    const user = req.currentUser;
    const inventory = await listOrderInventoryUsecase(typeof req.query.search === "string" ? req.query.search : undefined, user.id, user.permissions);

    logger.info("GET /orders/inventory - inventory returned", { count: inventory.length, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, inventory, "Order inventory fetched successfully");
  });
};

export default listInventoryController;
