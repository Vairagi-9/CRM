const updateOrderController = ({ updateOrderUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    const user = req.currentUser;

    logger.info("PUT /orders/:id - update order request", { orderId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const order = await updateOrderUsecase(id, req.body, user.id, user.permissions);

    logger.info("PUT /orders/:id - order updated", { orderId: id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, order, "Order updated successfully");
  });
};

export default updateOrderController;
