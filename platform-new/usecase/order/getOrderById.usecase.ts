const getOrderByIdUsecase = ({ orderModel, NotFoundError, AuthorizationError, logger }: any) => {
  return async (id: string, userId: string, userPermissions: string[]) => {
    const canReadAll =
      userPermissions.includes("*") ||
      userPermissions.includes("order:read");
    const canReadOwn = userPermissions.includes("order:read:own");

    if (!canReadAll && !canReadOwn) {
      logger.warn("Unauthorized order view attempt", { orderId: id, userId });
      throw new AuthorizationError("You do not have permission to view this order.");
    }

    const order = await orderModel.findById(id);

    if (!order) {
      logger.warn("Order not found", { orderId: id, userId });
      throw new NotFoundError("Order");
    }

    if (!canReadAll && canReadOwn) {
      if (order.created_by !== userId && order.sales_person_id !== userId) {
        logger.warn("Unauthorized own order view attempt", { orderId: id, userId });
        throw new AuthorizationError("You do not have permission to view this order.");
      }
    }

    return order;
  };
};

export default getOrderByIdUsecase;
