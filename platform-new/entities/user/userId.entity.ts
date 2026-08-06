const userIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid user ID format' },
  ], validations);
  return validations;
};

export default userIdEntity;
