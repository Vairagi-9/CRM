const listOrderItemsBySerialUsecase = ({ orderModel, AuthorizationError, logger }: any) => {
  return async (serialNumber: string, filters: Record<string, any>, userId: string, userPermissions: string[]) => {
    const canAccessAll =
      userPermissions.includes("*") ||
      userPermissions.includes("order:create") ||
      userPermissions.includes("order:read") ||
      userPermissions.includes("order:update");
    const canAccessOwn =
      userPermissions.includes("order:read:own") ||
      userPermissions.includes("order:update:own");

    if (!canAccessAll && !canAccessOwn) {
      logger.warn("Unauthorized order serial lookup", { userId, serialNumber });
      throw new AuthorizationError("You do not have permission to access order serial history.");
    }

    const scopedFilters = { ...filters };
    if (!canAccessAll && canAccessOwn) {
      scopedFilters.own_user_id = userId;
    }

    const result = await orderModel.listItemsBySerial(serialNumber, scopedFilters);
    logger.info("Order serial history fetched", { serialNumber, count: result.items.length });
    return result;
  };
};

export default listOrderItemsBySerialUsecase;
