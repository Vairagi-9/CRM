const stageIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "stageId",
        param: true,
        mandatory: true,
        message: "Invalid stage ID format",
      },
    ],
    validations,
  );

  return validations;
};

export default stageIdEntity;
