const inventoryIdEntity = (ExpressValidator: any) =>
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid inventory ID format' },
  ]);

export default inventoryIdEntity;
