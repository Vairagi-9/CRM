const orderItemIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.uuidValidator([
    { name: "itemId", param: true, mandatory: true, message: "Invalid order item ID format" },
  ], validations);
  return validations;
};

export default orderItemIdEntity;

