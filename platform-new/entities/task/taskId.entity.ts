const taskIdEntity = (ExpressValidator: any) =>
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid task ID format' },
  ]);

export default taskIdEntity;
