const deleteInventoryTypeUsecase = ({ inventoryTypesModel, NotFoundError, logger }: any) => {
  return async (id: string) => {
    logger.info('Deleting inventory type', { id });
    const existing = await inventoryTypesModel.findById(id);
    if (!existing) throw new NotFoundError('Inventory type');
    await inventoryTypesModel.deleteById(id);
    return { id };
  };
};

export default deleteInventoryTypeUsecase;
