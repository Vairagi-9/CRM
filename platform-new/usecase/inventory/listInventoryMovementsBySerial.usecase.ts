const listInventoryMovementsBySerialUsecase = ({ inventoryMovementsModel, logger }: any) => {
  return async (serialNumber: string, filters: Record<string, any> = {}) => {
    logger.info('Listing inventory movements by serial number', { serialNumber, filters });
    return inventoryMovementsModel.list({
      ...filters,
      serial_number: serialNumber,
    });
  };
};

export default listInventoryMovementsBySerialUsecase;
