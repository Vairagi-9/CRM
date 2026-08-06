const updateInvoiceEntity = (
  ExpressValidator: any,
  {
    isGstin,
    isInvoiceItemsArray,
  }: {
    isGstin: (value?: string | null) => boolean;
    isInvoiceItemsArray: (value: unknown) => boolean;
  },
) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      { name: "project_id", mandatory: false, nullable: true, message: "Select a valid project" },
      { name: "company_id", mandatory: false, nullable: true, message: "Select a valid company" },
      { name: "sales_person_id", mandatory: false, nullable: true, message: "Select a valid sales person" },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      { name: "pi_number", mandatory: false, message: "PI number must be a valid value" },
      { name: "po_number", mandatory: false, message: "PO number must be a valid value" },
      { name: "invoice_title", mandatory: false, message: "Invoice title must be a valid value" },
      { name: "customer_name", mandatory: false, message: "Customer name must be a valid value" },
      {
        name: "customer_gstin",
        mandatory: true,
        message: "Invalid GSTIN format",
        customValidators: [(value?: string) => isGstin(value)],
      },
      {
        name: "customer_address",
        mandatory: false,
        message: "Customer address must be a valid value",
        isHTML: true,
      },
      {
        name: "payment_terms",
        mandatory: false,
        message: "Payment terms must be a valid value",
        isHTML: true,
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      { name: "pi_date", mandatory: true, message: "Invoice date must be a valid date" },
      { name: "po_date", mandatory: false, message: "PO date must be a valid date" },
    ],
    validations,
  );

  ExpressValidator.floatValidator(
    [
      { name: "subtotal_amount", mandatory: false, nullable: true, min: 0, message: "Subtotal amount must be 0 or more" },
      {
        name: "tax_percent",
        mandatory: true,
        min: 0,
        max: 100,
        message: "Tax percentage must be between 0 and 100",
      },
      { name: "tax_amount", mandatory: false, nullable: true, min: 0, message: "Tax amount must be 0 or more" },
      { name: "total_amount", mandatory: false, nullable: true, min: 0, message: "Total amount must be 0 or more" },
      {
        name: "advance_percent",
        mandatory: true,
        min: 0,
        max: 100,
        message: "Advance percentage must be between 0 and 100",
      },
      { name: "advance_amount", mandatory: false, nullable: true, min: 0, message: "Advance amount must be 0 or more" },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "items",
        mandatory: false,
        minLength: 1,
        message: "Invoice items must contain valid rows",
        customValidators: [(value: unknown) => isInvoiceItemsArray(value)],
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "status",
        mandatory: false,
        message: "Status must be one of: generated, partially_paid, paid",
        customValidators: [(value?: string) => !value || ["generated", "partially_paid", "paid"].includes(value)],
      },
    ],
    validations,
  );

  return validations;
};

export default updateInvoiceEntity;
