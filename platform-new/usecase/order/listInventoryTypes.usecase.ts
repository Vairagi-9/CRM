const listInventoryTypesUsecase = ({ inventoryTypesModel, AuthorizationError, logger }: any) => {
  return async (filters: Record<string, any>, userId: string, userPermissions: string[]) => {
    const canAccess =
      userPermissions.includes("*") ||
      userPermissions.includes("order:create") ||
      userPermissions.includes("order:read") ||
      userPermissions.includes("order:update") ||
      userPermissions.includes("order:read:own") ||
      userPermissions.includes("order:update:own");

    if (!canAccess) {
      logger.warn("Unauthorized order inventory types list attempt", { userId });
      throw new AuthorizationError("You do not have permission to access inventory types.");
    }

    const result = await inventoryTypesModel.list(filters);
    logger.info("Order inventory types fetched", { count: result.items.length });
    return result;
  };
};

export default listInventoryTypesUsecase;
