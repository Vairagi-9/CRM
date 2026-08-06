const importFileIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "id",
        param: true,
        mandatory: true,
        message: "Invalid import file ID format",
      },
    ],
    validations,
  );

  return validations;
};

export default importFileIdEntity;
