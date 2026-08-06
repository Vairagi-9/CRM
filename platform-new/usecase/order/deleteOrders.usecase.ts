const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const deleteOrdersUsecase = ({ orderModel, AuthorizationError, logger }: any) => {
  return async (orderIds: unknown[], userId: string, userPermissions: string[]) => {
    const canDelete =
      userPermissions.includes("*") ||
      userPermissions.includes("order:delete");

    if (!canDelete) {
      logger.warn("Unauthorized order delete attempt", { userId, count: Array.isArray(orderIds) ? orderIds.length : 0 });
      throw new AuthorizationError("You do not have permission to delete orders.");
    }

    const requestedIds = Array.isArray(orderIds) ? orderIds : [];

    logger.info("Order delete started", { count: requestedIds.length, userId });

    const deleted: string[] = [];
    const failed: { id: string; reason: string }[] = [];
    const processedIds = new Set<string>();

    for (const rawOrderId of requestedIds) {
      const orderId = typeof rawOrderId === "string" ? rawOrderId.trim() : "";

      if (!orderId) {
        failed.push({ id: String(rawOrderId ?? ""), reason: "Missing order ID" });
        continue;
      }

      if (!UUID_REGEX.test(orderId)) {
        failed.push({ id: orderId, reason: "Invalid order ID format" });
        continue;
      }

      if (processedIds.has(orderId)) {
        failed.push({ id: orderId, reason: "Duplicate order ID" });
        continue;
      }

      processedIds.add(orderId);

      try {
        const existing = await orderModel.findById(orderId);

        if (!existing) {
          logger.warn("Order not found during delete", { orderId, userId });
          failed.push({ id: orderId, reason: "Order not found" });
          continue;
        }

        const deletedOrder = await orderModel.deleteById(orderId, userId);

        if (!deletedOrder) {
          failed.push({ id: orderId, reason: "Order not found" });
          continue;
        }
        deleted.push(orderId);
      } catch (error: any) {
        logger.error("Unexpected error during order delete", {
          orderId,
          userId,
          error: error.message,
        });
        failed.push({ id: orderId, reason: "Internal error" });
      }
    }

    logger.info("Order delete completed", {
      deleted: deleted.length,
      failed: failed.length,
      userId,
    });

    return {
      deleted: deleted.length,
      deletedIds: deleted,
      failed,
    };
  };
};

export default deleteOrdersUsecase;
