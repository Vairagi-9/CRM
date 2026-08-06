const getInventoryRepairSummaryUsecase = ({ inventoryMovementsModel, logger }: any) => {
  return async () => {
    logger.info('Getting inventory repair summary');
    return inventoryMovementsModel.getRepairSummary();
  };
};

export default getInventoryRepairSummaryUsecase;
