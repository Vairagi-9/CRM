const deleteOrderItemController = ({ deleteOrderItemUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id, itemId } = req.params;
    const user = req.currentUser;

    logger.info("DELETE /orders/:id/items/:itemId - delete order item request", {
      orderId: id,
      itemId,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const order = await deleteOrderItemUsecase(id, itemId, user.id, user.permissions);

    logger.info("DELETE /orders/:id/items/:itemId - order item deleted", {
      orderId: id,
      itemId,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, order, "Order item deleted successfully");
  });
};

export default deleteOrderItemController;
