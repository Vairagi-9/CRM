const createInvoiceEntity = (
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
      { name: "project_id", mandatory: true, message: "Select a valid project" },
      { name: "order_id", mandatory: true, message: "Select a valid order" },
      { name: "sales_person_id", mandatory: true, message: "Select a valid sales person" },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      { name: "pi_number", mandatory: true, message: "PI number is required" },
      { name: "po_number", mandatory: false, message: "PO number must be a valid value" },
      { name: "invoice_title", mandatory: false, message: "Invoice title must be a valid value" },
      { name: "customer_name", mandatory: false, message: "Customer name is required" },
      {
        name: "customer_gstin",
        mandatory: false,
        message: "Invalid GSTIN format",
        customValidators: [(value?: string) => !value || isGstin(value)],
      },
      {
        name: "customer_address",
        mandatory: false,
        message: "Customer address is required",
        isHTML: true,
      },
      {
        name: "payment_terms",
        mandatory: true,
        message: "Payment terms are required",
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
      { name: "total_amount", mandatory: true, min: 0, message: "Total amount must be 0 or more" },
      {
        name: "advance_percent",
        mandatory: true,
        min: 0.01,
        max: 100,
        message: "Advance percentage is required and must be greater than 0 and at most 100",
      },
      { name: "advance_amount", mandatory: false, nullable: true, min: 0, message: "Advance amount must be 0 or more" },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "items",
        mandatory: true,
        minLength: 1,
        message: "Add at least one valid invoice item",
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

export default createInvoiceEntity;
