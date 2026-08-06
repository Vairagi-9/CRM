const addOrderItemsController = ({ addOrderItemsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    const user = req.currentUser;

    logger.info("POST /orders/:id/items - add order items request", { orderId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const order = await addOrderItemsUsecase(id, req.body.items, user.id, user.permissions);

    logger.info("POST /orders/:id/items - order items added", { orderId: id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, order, "Order items added successfully");
  });
};

export default addOrderItemsController;
