const listInventoryMovementsByInventoryUsecase = ({ inventoryMovementsModel, logger }: any) => {
  return async (inventoryId: string, filters: Record<string, any> = {}) => {
    logger.info('Listing inventory movements by inventory', { inventoryId, filters });
    return inventoryMovementsModel.list({
      ...filters,
      inventory_id: inventoryId,
    });
  };
};

export default listInventoryMovementsByInventoryUsecase;
