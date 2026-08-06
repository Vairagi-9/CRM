const commentIdEntity = (ExpressValidator: any) =>
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid comment ID format' },
  ]);

export default commentIdEntity;
