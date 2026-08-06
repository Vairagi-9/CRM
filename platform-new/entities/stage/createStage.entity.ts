const createStageEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "name",
        mandatory: true,
        minLength: 1,
        maxLength: 150,
        message: "Stage name must be between 1 and 150 characters",
      },
    ],
    validations,
  );

  ExpressValidator.numberValidator(
    [
      {
        name: "order_number",
        nullable: true,
        min: 1,
        message: "Order number must be a positive integer",
      },
    ],
    validations,
  );

  return validations;
};

export default createStageEntity;
