const assigneeUserIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.uuidValidator(
    [
      {
        name: "id",
        param: true,
        mandatory: true,
        message: "Invalid project ID format",
      },
      {
        name: "userId",
        param: true,
        mandatory: true,
        message: "Invalid user ID format",
      },
    ],
    validations,
  );
  return validations;
};

export default assigneeUserIdEntity;
