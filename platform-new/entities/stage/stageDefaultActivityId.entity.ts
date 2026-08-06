const stageDefaultActivityIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "templateId",
        param: true,
        mandatory: true,
        message: "Invalid template ID format",
      },
    ],
    validations,
  );

  return validations;
};

export default stageDefaultActivityIdEntity;
