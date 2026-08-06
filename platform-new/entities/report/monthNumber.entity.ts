const monthNumberEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.numberValidator(
    [
      {
        name: "monthNumber",
        param: true,
        mandatory: true,
        min: 1,
        max: 12,
        message: "monthNumber must be between 1 and 12",
      },
    ],
    validations,
  );

  return validations;
};

export default monthNumberEntity;
