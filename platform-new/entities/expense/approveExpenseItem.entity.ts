const approveExpenseItemEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.floatValidator(
    [
      {
        name: "approved_amount",
        nullable: true,
        min: 0,
        message: "approved_amount must be 0 or greater",
      },
    ],
    validations,
  );

  return validations;
};

export default approveExpenseItemEntity;
