const listProjectHistoryByInventoryUsecase = ({ inventoryModel, logger }: any) => {
  return async (inventoryId: string, filters: any) => {
    logger.info('Listing inventory history by inventory', { inventoryId, filters });
    return inventoryModel.listProjectHistoryByInventory(inventoryId, filters);
  };
};

export default listProjectHistoryByInventoryUsecase;
