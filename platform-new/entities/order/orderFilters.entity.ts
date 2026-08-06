import { OrderStatus } from "../../enums/order.enum";

const ALLOWED_SORT_FIELDS = [
  "created_at",
  "updated_at",
  "order_date",
  "po_number",
  "so_code",
  "docket_number",
  "status",
  "project_name",
  "company_name",
  "expected_dispatch_date",
  "actual_dispatch_date",
  "total_order_amount",
];

const orderFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator([
    { name: "company_id", query: true, nullable: true, message: "Invalid company ID format" },
    { name: "project_id", query: true, nullable: true, message: "Invalid project ID format" },
    { name: "inventory_type_id", query: true, nullable: true, message: "Invalid inventory type ID format" },
  ], validations);

  ExpressValidator.dateValidator([
    { name: "order_date_from", query: true, nullable: true, message: "Invalid from date format" },
    { name: "order_date_to", query: true, nullable: true, message: "Invalid to date format" },
    { name: "expected_dispatch_date_from", query: true, nullable: true, message: "Invalid expected dispatch from date format" },
    { name: "expected_dispatch_date_to", query: true, nullable: true, message: "Invalid expected dispatch to date format" },
    { name: "actual_dispatch_date_from", query: true, nullable: true, message: "Invalid actual dispatch from date format" },
    { name: "actual_dispatch_date_to", query: true, nullable: true, message: "Invalid actual dispatch to date format" },
  ], validations);

  ExpressValidator.stringValidator([
    { name: "search", query: true, nullable: true, maxLength: 100, message: "Search query too long" },
    { name: "po_number", query: true, nullable: true, maxLength: 100, message: "PO number is too long" },
    { name: "so_code", query: true, nullable: true, maxLength: 100, message: "SO code is too long" },
    { name: "docket_number", query: true, nullable: true, maxLength: 100, message: "Docket number is too long" },
  ], validations);

  ExpressValidator.numberValidator([
    { name: "page", query: true, nullable: true, min: 1, message: "Page must be a positive integer" },
    { name: "limit", query: true, nullable: true, min: 1, max: 100, message: "Limit must be between 1 and 100" },
  ], validations);

  ExpressValidator.booleanValidator([
    { name: "has_expected_dispatch_date", query: true, nullable: true, message: "has_expected_dispatch_date must be a boolean" },
    { name: "has_actual_dispatch_date", query: true, nullable: true, message: "has_actual_dispatch_date must be a boolean" },
  ], validations);

  ExpressValidator.fieldExistsValidator([
    { name: "status", query: true, nullable: true, customValidators: [
      (value: string) => {
        if (value && !Object.values(OrderStatus).includes(value as OrderStatus)) {
          throw new Error("Invalid order status");
        }
        return true;
      },
    ]},
    { name: "sortBy", query: true, nullable: true, message: "Invalid sort field", customValidators: [
      (value: string) => {
        if (value && !ALLOWED_SORT_FIELDS.includes(value)) throw new Error("Invalid sort field");
        return true;
      },
    ]},
    { name: "sortOrder", query: true, nullable: true, message: "Sort order must be asc or desc", customValidators: [
      (value: string) => {
        if (value && !["asc", "desc"].includes(value)) throw new Error("Sort order must be asc or desc");
        return true;
      },
    ]},
  ], validations);

  return validations;
};

export default orderFiltersEntity;
