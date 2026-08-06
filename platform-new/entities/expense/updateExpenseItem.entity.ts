const updateExpenseItemEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "receipt_url",
        nullable: false,
        minLength: 1,
        maxLength: 2000,
        message: "receipt_url must be between 1 and 2000 characters",
      },
      {
        name: "category",
        nullable: true,
        maxLength: 100,
        message: "category must be at most 100 characters",
      },
      {
        name: "status",
        nullable: true,
        message: "Invalid expense item status",
        customValidators: [
          (value: string) => {
            if (
              value &&
              !["pending", "approved", "rejected"].includes(
                String(value).toLowerCase(),
              )
            ) {
              throw new Error("Invalid expense item status");
            }
            return true;
          },
        ],
      },
      {
        name: "rejection_reason",
        nullable: true,
        maxLength: 5000,
        message: "rejection_reason must be at most 5000 characters",
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [{ name: "expense_date", nullable: true, message: "expense_date must be a valid date" }],
    validations,
  );

  ExpressValidator.floatValidator(
    [
      { name: "amount", nullable: true, min: 0.01, message: "amount must be greater than 0" },
      { name: "approved_amount", nullable: true, min: 0, message: "approved_amount must be 0 or greater" },
    ],
    validations,
  );

  return validations;
};

export default updateExpenseItemEntity;
