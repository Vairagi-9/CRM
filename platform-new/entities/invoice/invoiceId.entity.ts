const invoiceIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [{ name: "id", mandatory: true, param: true, message: "Invalid invoice ID format" }],
    validations,
  );

  return validations;
};

export default invoiceIdEntity;
