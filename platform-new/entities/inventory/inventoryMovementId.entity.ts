const inventoryMovementIdEntity = (ExpressValidator: any) =>
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid inventory movement ID format' },
  ]);

export default inventoryMovementIdEntity;
