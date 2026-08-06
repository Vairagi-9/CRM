const documentIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, message: 'Invalid document ID format' },
  ], validations);
  return validations;
};

export default documentIdEntity;
