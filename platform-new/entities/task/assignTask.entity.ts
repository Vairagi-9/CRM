const assignTaskEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid task ID format' },
    { name: 'assignToUserId', mandatory: true, message: 'Assign to user ID is required and must be a valid UUID' },
  ], validations);
  return validations;
};

export default assignTaskEntity;
