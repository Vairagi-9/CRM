const listInventoryTypesUsecase = ({ inventoryTypesModel, logger }: any) => {
  return async (filters: Record<string, any> = {}) => {
    logger.info('Listing inventory types', { filters });
    return inventoryTypesModel.list(filters);
  };
};

export default listInventoryTypesUsecase;
