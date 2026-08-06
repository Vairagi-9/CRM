const rejectExpenseItemEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "rejection_reason",
        mandatory: true,
        minLength: 1,
        maxLength: 2000,
        message: "rejection_reason is required",
      },
    ],
    validations,
  );

  return validations;
};

export default rejectExpenseItemEntity;
