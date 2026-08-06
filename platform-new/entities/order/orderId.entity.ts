const orderIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.uuidValidator([
    { name: "id", param: true, mandatory: true, message: "Invalid order ID format" },
  ], validations);
  return validations;
};

export default orderIdEntity;

