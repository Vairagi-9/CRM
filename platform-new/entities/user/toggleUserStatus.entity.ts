const toggleUserStatusEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid user ID format' },
  ], validations);
  ExpressValidator.booleanValidator([
    { name: 'isActive', mandatory: true, message: 'isActive must be a boolean' },
  ], validations);
  return validations;
};

export default toggleUserStatusEntity;
