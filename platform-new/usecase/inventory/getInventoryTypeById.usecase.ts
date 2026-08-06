const getInventoryTypeByIdUsecase = ({ inventoryTypesModel, NotFoundError, logger }: any) => {
  return async (id: string) => {
    logger.info('Getting inventory type by id', { id });
    const item = await inventoryTypesModel.findById(id);
    if (!item) throw new NotFoundError('Inventory type');
    return item;
  };
};

export default getInventoryTypeByIdUsecase;
