const importContactsToFileEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "name",
        nullable: true,
        maxLength: 255,
        message: "Name cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "state",
        nullable: true,
        maxLength: 100,
        message: "State cannot exceed 100 characters",
        isHTML: true,
      },
    ],
    validations,
  );

  return validations;
};

export default importContactsToFileEntity;

