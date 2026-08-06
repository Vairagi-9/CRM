const projectOrdersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "project_id",
        query: true,
        mandatory: true,
        message: "Invalid project ID format",
      },
    ],
    validations,
  );

  return validations;
};

export default projectOrdersEntity;
