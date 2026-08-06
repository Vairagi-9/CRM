const UUID_V1_TO_V8_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const companyCrudIdEntityFactory = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "id",
        param: true,
        mandatory: true,
        message: "Invalid company ID format",
        customValidators: [(value: string) => UUID_V1_TO_V8_REGEX.test(value)],
      },
    ],
    validations,
  );

  return validations;
};

export default companyCrudIdEntityFactory;
