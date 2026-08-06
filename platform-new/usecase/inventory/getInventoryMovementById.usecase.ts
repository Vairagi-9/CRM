const getInventoryMovementByIdUsecase = ({ inventoryMovementsModel, NotFoundError, logger }: any) => {
  return async (id: string) => {
    logger.info('Getting inventory movement by id', { id });
    const item = await inventoryMovementsModel.findById(id);
    if (!item) throw new NotFoundError('Inventory movement');
    return item;
  };
};

export default getInventoryMovementByIdUsecase;
