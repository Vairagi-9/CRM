const listInventoryMovementsUsecase = ({ inventoryMovementsModel, logger }: any) => {
  return async (filters: Record<string, any> = {}) => {
    logger.info('Listing inventory movements', { filters });
    return inventoryMovementsModel.list(filters);
  };
};

export default listInventoryMovementsUsecase;
