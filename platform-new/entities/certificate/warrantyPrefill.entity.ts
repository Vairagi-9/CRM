const warrantyPrefillEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "projectId",
        param: true,
        mandatory: true,
        message: "Invalid project ID format",
      },
      {
        name: "order_id",
        query: true,
        mandatory: false,
        message: "Invalid order ID format",
      },
    ],
    validations,
  );

  return validations;
};

export default warrantyPrefillEntity;
