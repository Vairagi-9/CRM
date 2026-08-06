const inventoryProjectIdEntity = (ExpressValidator: any) =>
  ExpressValidator.uuidValidator([
    { name: 'projectId', param: true, mandatory: true, message: 'Invalid project ID format' },
  ]);

export default inventoryProjectIdEntity;
