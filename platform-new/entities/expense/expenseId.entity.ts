const expenseIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [{ name: "id", param: true, mandatory: true, message: "Invalid expense ID format" }],
    validations,
  );

  return validations;
};

export default expenseIdEntity;
