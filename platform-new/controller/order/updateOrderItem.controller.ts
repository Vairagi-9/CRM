const updateOrderItemController = ({ updateOrderItemUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id, itemId } = req.params;
    const user = req.currentUser;

    logger.info("PATCH /orders/:id/items/:itemId - update order item request", { orderId: id, itemId, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const order = await updateOrderItemUsecase(id, itemId, req.body, user.id, user.permissions);

    logger.info("PATCH /orders/:id/items/:itemId - order item updated", { orderId: id, itemId, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, order, "Order item updated successfully");
  });
};

export default updateOrderItemController;
