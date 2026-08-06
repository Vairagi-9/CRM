const expensePdfEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator(
    [
      {
        name: "embedded_attachments",
        mandatory: false,
        minLength: 0,
        maxLength: 25,
        message: "embedded_attachments must be an array with at most 25 items",
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "embeddedAttachments",
        mandatory: false,
        minLength: 0,
        maxLength: 25,
        message: "embeddedAttachments must be an array with at most 25 items",
      },
    ],
    validations,
  );

  return validations;
};

export default expensePdfEntity;

