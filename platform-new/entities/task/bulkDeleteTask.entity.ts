const bulkDeleteTaskEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.arrayValidator([
    {
      name: 'taskIds',
      mandatory: true,
      minLength: 1,
      message: 'taskIds must be a non-empty array',
    },
  ], validations);
  return validations;
};

export default bulkDeleteTaskEntity;
