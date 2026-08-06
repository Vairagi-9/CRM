const leadIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "id",
        param: true,
        mandatory: true,
        message: "Lead ID must be a valid UUID",
      },
    ],
    validations,
  );

  return validations;
};

export default leadIdEntity;
