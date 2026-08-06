const projectIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.uuidValidator(
    [
      {
        name: "id",
        param: true,
        mandatory: true,
        message: "Invalid project ID format",
      },
    ],
    validations,
  );
  return validations;
};

export default projectIdEntity;
