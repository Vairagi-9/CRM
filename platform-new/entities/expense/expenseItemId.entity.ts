const expenseItemIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      { name: "itemId", param: true, mandatory: true, message: "Invalid expense item ID format" },
    ],
    validations,
  );

  return validations;
};

export default expenseItemIdEntity;
