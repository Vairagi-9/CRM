const reportIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [{ name: "id", param: true, mandatory: true, message: "Invalid report target ID format" }],
    validations,
  );

  return validations;
};

export default reportIdEntity;
