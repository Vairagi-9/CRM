const contactIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "id",
        param: true,
        mandatory: true,
        message: "Invalid contact ID format",
      },
    ],
    validations,
  );

  return validations;
};

export default contactIdEntity;
