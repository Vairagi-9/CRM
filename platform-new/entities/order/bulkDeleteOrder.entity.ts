const bulkDeleteOrderEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator([
    {
      name: "orderIds",
      mandatory: true,
      minLength: 1,
      message: "orderIds must be a non-empty array",
    },
  ], validations);

  return validations;
};

export default bulkDeleteOrderEntity;

