const listInventoryUsecase = ({ orderModel, AuthorizationError, logger }: any) => {
  return async (search: string | undefined, userId: string, userPermissions: string[]) => {
    const canAccess =
      userPermissions.includes("*") ||
      userPermissions.includes("order:create") ||
      userPermissions.includes("order:read") ||
      userPermissions.includes("order:update") ||
      userPermissions.includes("order:read:own") ||
      userPermissions.includes("order:update:own");

    if (!canAccess) {
      logger.warn("Unauthorized order inventory list attempt", { userId });
      throw new AuthorizationError("You do not have permission to access order inventory.");
    }

    const inventory = await orderModel.listInventory(search);
    logger.info("Order inventory fetched", { count: inventory.length, search: search ?? null });
    return inventory;
  };
};

export default listInventoryUsecase;
