const updateInventoryTypeUsecase = ({ inventoryTypesModel, NotFoundError, logger }: any) => {
  return async (id: string, data: any, userId?: string) => {
    logger.info('Updating inventory type', { id, userId });

    const existing = await inventoryTypesModel.findById(id);
    if (!existing) throw new NotFoundError('Inventory type');

    return inventoryTypesModel.updateById(id, {
      ...data,
      updated_by: userId ?? data?.updated_by,
    });
  };
};

export default updateInventoryTypeUsecase;
