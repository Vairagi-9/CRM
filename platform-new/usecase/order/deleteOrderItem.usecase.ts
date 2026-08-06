const deleteOrderItemUsecase = ({ orderModel, NotFoundError, AuthorizationError, logger }: any) => {
  return async (orderId: string, itemId: string, userId: string, userPermissions: string[]) => {
    const canUpdateAll =
      userPermissions.includes("*") ||
      userPermissions.includes("order:update");
    const canUpdateOwn = userPermissions.includes("order:update:own");

    if (!canUpdateAll && !canUpdateOwn) {
      logger.warn("Unauthorized order item delete attempt", { orderId, itemId, userId });
      throw new AuthorizationError("You do not have permission to update this order.");
    }

    const existingOrder = await orderModel.findById(orderId);

    if (!existingOrder) {
      logger.warn("Order not found for item delete", { orderId, itemId, userId });
      throw new NotFoundError("Order");
    }

    if (!canUpdateAll && canUpdateOwn) {
      if (existingOrder.created_by !== userId && existingOrder.sales_person_id !== userId) {
        logger.warn("Unauthorized own order item delete attempt", { orderId, itemId, userId });
        throw new AuthorizationError("You do not have permission to update this order.");
      }
    }

    const existingItem = await orderModel.findItemById(orderId, itemId);
    if (!existingItem) {
      logger.warn("Order item not found for delete", { orderId, itemId, userId });
      throw new NotFoundError("Order item");
    }

    const updated = await orderModel.deleteItem(orderId, itemId, userId);

    if (!updated) {
      throw new NotFoundError("Order item");
    }

    logger.info("Order item deleted successfully", { orderId, itemId, userId });
    return updated;
  };
};

export default deleteOrderItemUsecase;
