import { InvoiceStatus } from "../../enums";

const createSortByValidator = (allowedValues: string[]) => (value: string) =>
  !value || allowedValues.includes(value);

const createSortOrderValidator = (value: string) =>
  !value || ["asc", "desc"].includes(value);

const invoiceFiltersEntity = (
  ExpressValidator: any,
) => {
  const validations: any[] = [];
  const allowedStatuses = Object.values(InvoiceStatus);

  ExpressValidator.uuidValidator(
    [
      { name: "project_id", query: true, mandatory: false, message: "Invalid project ID format" },
      { name: "company_id", query: true, mandatory: false, message: "Invalid company ID format" },
      { name: "order_id", query: true, mandatory: false, message: "Invalid order ID format" },
      { name: "created_by", query: true, mandatory: false, message: "Invalid created by user ID format" },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      { name: "pi_date_from", query: true, mandatory: false, message: "Invalid PI from date format" },
      { name: "pi_date_to", query: true, mandatory: false, message: "Invalid PI to date format" },
      { name: "created_at_from", query: true, mandatory: false, message: "Invalid created from date format" },
      { name: "created_at_to", query: true, mandatory: false, message: "Invalid created to date format" },
      { name: "updated_at_from", query: true, mandatory: false, message: "Invalid updated from date format" },
      { name: "updated_at_to", query: true, mandatory: false, message: "Invalid updated to date format" },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      { name: "search", query: true, mandatory: false, message: "Invalid search value" },
      { name: "project_name", query: true, mandatory: false, message: "Invalid project name value" },
      { name: "so_code", query: true, mandatory: false, message: "Invalid order code value" },
      { name: "po_number", query: true, mandatory: false, message: "Invalid order number value" },
      { name: "sales_person_name", query: true, mandatory: false, message: "Invalid sales representative name value" },
      {
        name: "status",
        query: true,
        mandatory: false,
        message: "Invoice status must be generated, partially_paid, or paid",
        customValidators: [
          (value: string) => !value || allowedStatuses.includes(value as any),
        ],
      },
      {
        name: "sortBy",
        query: true,
        mandatory: false,
        message: "Invalid sortBy value",
        customValidators: [
          createSortByValidator([
            "created_at",
            "updated_at",
            "pi_date",
            "pi_number",
            "total_amount",
            "paid_amount",
            "due_amount",
            "status",
          ]),
        ],
      },
      {
        name: "sortOrder",
        query: true,
        mandatory: false,
        message: "Invalid sortOrder value",
        customValidators: [createSortOrderValidator],
      },
    ],
    validations,
  );

  ExpressValidator.numberValidator(
    [
      { name: "page", query: true, mandatory: false, min: 1, message: "Invalid page value" },
      { name: "limit", query: true, mandatory: false, min: 1, max: 100, message: "Invalid limit value" },
    ],
    validations,
  );

  return validations;
};

export default invoiceFiltersEntity;
