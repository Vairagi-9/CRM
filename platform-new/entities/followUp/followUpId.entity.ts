const followUpIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "id",
        param: true,
        mandatory: true,
        message: "Invalid follow up ID format",
      },
    ],
    validations,
  );

  return validations;
};

export default followUpIdEntity;
