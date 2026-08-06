const licenceKeyCreateEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "project_id",
        mandatory: true,
        message: "Select a valid project",
      },
      {
        name: "order_id",
        mandatory: true,
        message: "Select a valid order",
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      { name: "client_name", mandatory: false, message: "Client name must be valid" },
      { name: "address", mandatory: false, message: "Address is required" },
      { name: "contact_email", mandatory: false, message: "Contact email must be valid" },
      { name: "phone_number", mandatory: false, message: "Phone number must be valid" },
      { name: "end_client_first_word", mandatory: false, message: "End client word must be valid" },
      { name: "license_key", mandatory: false, message: "License key must be valid" },
      { name: "so_code", mandatory: false, message: "SO code must be valid" },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      {
        name: "date",
        mandatory: true,
        message: "Date must be a valid date",
      },
    ],
    validations,
  );

  return validations;
};

export default licenceKeyCreateEntity;
