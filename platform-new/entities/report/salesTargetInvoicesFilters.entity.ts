const salesTargetInvoicesFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.numberValidator(
    [
      {
        name: "page",
        query: true,
        nullable: true,
        min: 1,
        message: "page must be a positive integer",
      },
      {
        name: "limit",
        query: true,
        nullable: true,
        min: 1,
        max: 100,
        message: "limit must be between 1 and 100",
      },
    ],
    validations,
  );

  return validations;
};

export default salesTargetInvoicesFiltersEntity;
