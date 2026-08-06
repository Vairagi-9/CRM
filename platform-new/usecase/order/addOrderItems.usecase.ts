import {
  getInventoryIdsFromItems,
  normalizeOrderItems,
  resolveItemsWithInventoryPrices,
} from "../../utils/orderPayload";

const addOrderItemsUsecase = ({
  orderModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  logger,
}: any) => {
  return async (orderId: string, itemsPayload: unknown, userId: string, userPermissions: string[]) => {
    try {
      const canUpdateAll =
        userPermissions.includes("*") ||
        userPermissions.includes("order:update");
      const canUpdateOwn = userPermissions.includes("order:update:own");

      if (!canUpdateAll && !canUpdateOwn) {
        logger.warn("Unauthorized order item add attempt", { orderId, userId });
        throw new AuthorizationError("You do not have permission to update this order.");
      }

      const existing = await orderModel.findById(orderId);

      if (!existing) {
        logger.warn("Order not found for item add", { orderId, userId });
        throw new NotFoundError("Order");
      }

      if (!canUpdateAll && canUpdateOwn) {
        if (existing.created_by !== userId && existing.sales_person_id !== userId) {
          logger.warn("Unauthorized own order item add attempt", { orderId, userId });
          throw new AuthorizationError("You do not have permission to update this order.");
        }
      }

      const items = normalizeOrderItems(itemsPayload, ValidationError);
      const uniqueInventoryIds = getInventoryIdsFromItems(items);
      const inventoryRecords = await orderModel.getInventoryRecords(uniqueInventoryIds);

      if (inventoryRecords.length !== uniqueInventoryIds.length) {
        throw new ValidationError("One or more inventory items do not exist");
      }

      const pricedItems = resolveItemsWithInventoryPrices(items, inventoryRecords, ValidationError);

      const updated = await orderModel.addItems(orderId, pricedItems, userId, true);

      logger.info("Order items added successfully", { orderId, count: items.length, userId });
      return updated;
    } catch (error: any) {
      throw error;
    }
  };
};

export default addOrderItemsUsecase;
