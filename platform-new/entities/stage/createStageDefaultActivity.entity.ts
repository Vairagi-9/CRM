const createStageDefaultActivityEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "name",
        mandatory: true,
        minLength: 1,
        maxLength: 150,
        message: "Template name must be between 1 and 150 characters",
        isHTML: false,
      },
      {
        name: "description",
        nullable: true,
        maxLength: 1000,
        message: "Description must be at most 1000 characters",
        isHTML: true,
      },
      {
        name: "priority",
        nullable: true,
        message: "Priority must be low, medium, or high",
        isHTML: false,
        customValidators: [
          (value: string) => !value || ["low", "medium", "high"].includes(value),
        ],
      },
    ],
    validations,
  );

  ExpressValidator.numberValidator(
    [
      {
        name: "expected_time",
        nullable: true,
        min: 0,
        message: "Expected time must be a positive number or zero",
      },
    ],
    validations,
  );

  return validations;
};

export default createStageDefaultActivityEntity;
