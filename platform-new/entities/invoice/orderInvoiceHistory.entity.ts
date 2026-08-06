const orderInvoiceHistoryEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "project_id",
        query: true,
        mandatory: true,
        message: "Invalid project ID format",
      },
      {
        name: "order_id",
        query: true,
        mandatory: true,
        message: "Invalid order ID format",
      },
      {
        name: "exclude_invoice_id",
        query: true,
        mandatory: false,
        message: "Invalid invoice ID format",
      },
    ],
    validations,
  );

  return validations;
};

export default orderInvoiceHistoryEntity;
