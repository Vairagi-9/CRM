const prefillInvoiceEntity = (
  ExpressValidator: any,
  { isGstin }: { isGstin: (value?: string | null) => boolean },
) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      { name: "project_id", mandatory: true, message: "Select a valid project" },
      { name: "order_id", mandatory: true, message: "Select a valid order" },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "customer_gstin",
        mandatory: false,
        message: "Invalid GSTIN format",
        customValidators: [(value?: string) => !value || isGstin(value)],
      },
      {
        name: "gstin",
        mandatory: false,
        message: "Invalid GSTIN format",
        customValidators: [(value?: string) => !value || isGstin(value)],
      },
    ],
    validations,
  );

  return validations;
};

export default prefillInvoiceEntity;
