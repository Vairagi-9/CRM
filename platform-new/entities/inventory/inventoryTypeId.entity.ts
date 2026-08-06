const inventoryTypeIdEntity = (ExpressValidator: any) =>
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid inventory type ID format' },
  ]);

export default inventoryTypeIdEntity;
