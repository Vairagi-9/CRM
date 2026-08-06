 
import { isUuid } from "../../utils/orderPayload";
 
const updateOrderItemUsecase = ({
  orderModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  logger,
}: any) => {
  return async (orderId: string, itemId: string, data: any, userId: string, userPermissions: string[]) => {
    try {
      const canUpdateAll =
        userPermissions.includes("*") ||
        userPermissions.includes("order:update");
      const canUpdateOwn = userPermissions.includes("order:update:own");
 
      if (!canUpdateAll && !canUpdateOwn) {
        logger.warn("Unauthorized order item update attempt", { orderId, itemId, userId });
        throw new AuthorizationError("You do not have permission to update this order.");
      }
 
      const existingOrder = await orderModel.findById(orderId);
 
      if (!existingOrder) {
        logger.warn("Order not found for item update", { orderId, itemId, userId });
        throw new NotFoundError("Order");
      }
 
      if (!canUpdateAll && canUpdateOwn) {
        if (existingOrder.created_by !== userId && existingOrder.sales_person_id !== userId) {
          logger.warn("Unauthorized own order item update attempt", { orderId, itemId, userId });
          throw new AuthorizationError("You do not have permission to update this order.");
        }
      }
 
      const existingItem = await orderModel.findItemById(orderId, itemId);
      if (!existingItem) {
        logger.warn("Order item not found for update", { orderId, itemId, userId });
        throw new NotFoundError("Order item");
      }
 
      const hasInventoryId = data.inventory_id !== undefined && data.inventory_id !== null && data.inventory_id !== "";
      const hasCustomItemName = typeof data.custom_item_name === "string" && data.custom_item_name.trim().length > 0;
      const hasSerialNumber = typeof data.serial_number === "string" && data.serial_number.trim().length > 0;
 
      if (hasInventoryId && hasCustomItemName) {
        throw new ValidationError("Provide either inventory_id or custom_item_name, not both");
      }
 
      if (hasSerialNumber && data.serial_number.trim().length > 255) {
        throw new ValidationError("serial_number must be at most 255 characters");
      }
 
      if (hasInventoryId) {
        if (!isUuid(data.inventory_id)) {
          throw new ValidationError("inventory_id must be a valid UUID");
        }
 
        const inventoryRecords = await orderModel.getInventoryRecords([data.inventory_id]);
        if (!inventoryRecords.length) {
          throw new ValidationError("inventory_id does not exist");
        }
      }
 
      if (data.quantity !== undefined && (!Number.isFinite(Number(data.quantity)) || Number(data.quantity) <= 0)) {
        throw new ValidationError("quantity must be a positive number");
      }
 
      let nextUnitPrice: number | undefined;
      let nextInventoryId: string | null | undefined;
      let nextCustomItemName: string | null | undefined;
 
      if (hasInventoryId) {
        const inventoryRecords = await orderModel.getInventoryRecords([data.inventory_id]);
        const price = Number(inventoryRecords[0]?.inventory?.price ?? 0);
 
        if (Number.isNaN(price) || price < 0) {
          throw new ValidationError(`Invalid inventory price for item ${data.inventory_id}`);
        }
 
        nextUnitPrice = Number(price.toFixed(2));
        nextInventoryId = data.inventory_id;
        nextCustomItemName = null;
      } else if (data.inventory_id === null || data.inventory_id === "") {
        nextInventoryId = null;
      }
 
      if (data.custom_item_name !== undefined) {
        const normalizedName = typeof data.custom_item_name === "string" ? data.custom_item_name.trim() : "";
        nextCustomItemName = normalizedName || null;
      }
 
      const resolvedCustomName =
        nextCustomItemName !== undefined ? nextCustomItemName : existingItem.custom_item_name ?? null;
      const resolvedInventoryId =
        nextInventoryId !== undefined ? nextInventoryId : existingItem.inventory_id ?? null;
 
      if (resolvedInventoryId && resolvedCustomName) {
        throw new ValidationError("Provide either inventory_id or custom_item_name, not both");
      }
 
      if (!resolvedInventoryId && !resolvedCustomName) {
        throw new ValidationError("custom_item_name is required when inventory_id is not provided");
      }
 
      if (hasSerialNumber && !resolvedInventoryId) {
        throw new ValidationError("serial_number is only allowed for inventory items");
      }
 
      if (!resolvedInventoryId) {
        const customPrice = data.unit_price !== undefined ? Number(data.unit_price) : existingItem.unit_price;
        if (!Number.isFinite(customPrice) || customPrice < 0) {
          throw new ValidationError("unit_price must be a non-negative number for custom items");
        }
        nextUnitPrice = Number(customPrice.toFixed(2));
      }
 
      const nextSerialNumber = data.serial_number !== undefined
        ? (typeof data.serial_number === "string" ? data.serial_number.trim() || null : data.serial_number)
        : undefined;
      const nextSerialNumbers = Array.isArray(data.serial_numbers)
        ? data.serial_numbers.map((value: unknown) => String(value ?? "").trim()).filter(Boolean)
        : undefined;
 
      if (nextSerialNumbers && nextSerialNumbers.length) {
        if (data.quantity !== undefined && Number(data.quantity) !== nextSerialNumbers.length) {
          throw new ValidationError("serial_numbers count must match quantity");
        }
      }
 
      if (nextSerialNumbers && nextSerialNumbers.length) {
        const expandedItems = nextSerialNumbers.map((serial: string) => ({
          inventory_id: nextInventoryId,
          custom_item_name: nextCustomItemName,
          serial_number: serial,
          quantity: 1,
          unit_price: nextUnitPrice ?? existingItem.unit_price,
        }));
        const updated = await orderModel.updateItem(orderId, itemId, expandedItems[0], userId, true);
        if (expandedItems.length > 1) {
          await orderModel.addItems(orderId, expandedItems.slice(1), userId, true);
        }
        return updated;
      }
 
      const updated = await orderModel.updateItem(orderId, itemId, {
        inventory_id: nextInventoryId,
        custom_item_name: nextCustomItemName,
        serial_number: nextSerialNumber,
        quantity: data.quantity !== undefined ? Number(data.quantity) : undefined,
        unit_price: nextUnitPrice,
      }, userId, true);
 
      if (!updated) {
        throw new NotFoundError("Order item");
      }
 
      logger.info("Order item updated successfully", { orderId, itemId, userId });
      return updated;
    } catch (error: any) {
      throw error;
    }
  };
};
 
export default updateOrderItemUsecase;