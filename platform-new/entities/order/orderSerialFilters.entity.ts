const ALLOWED_SORT_FIELDS = [
  "created_at",
  "order_date",
  "quantity",
  "unit_price",
  "total_price",
  "po_number",
];

const orderSerialFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator([
    { name: "project_id", query: true, nullable: true, message: "Invalid project ID format" },
  ], validations);

  ExpressValidator.stringValidator([
    { name: "po_number", query: true, nullable: true, maxLength: 100, message: "PO number is too long" },
    { name: "order_date_from", query: true, nullable: true, maxLength: 50, message: "Invalid from date format" },
    { name: "order_date_to", query: true, nullable: true, maxLength: 50, message: "Invalid to date format" },
    {
      name: "sortBy",
      query: true,
      nullable: true,
      message: "Invalid sort field",
      customValidators: [
        (value: string) => {
          if (value && !ALLOWED_SORT_FIELDS.includes(value)) {
            throw new Error("Invalid sort field");
          }
          return true;
        },
      ],
    },
    {
      name: "sortOrder",
      query: true,
      nullable: true,
      message: "Sort order must be asc or desc",
      customValidators: [
        (value: string) => {
          if (value && !["asc", "desc"].includes(value)) {
            throw new Error("Sort order must be asc or desc");
          }
          return true;
        },
      ],
    },
  ], validations);

  ExpressValidator.numberValidator([
    { name: "page", query: true, nullable: true, min: 1, message: "Page must be a positive integer" },
    { name: "limit", query: true, nullable: true, min: 1, max: 100, message: "Limit must be between 1 and 100" },
  ], validations);

  return validations;
};

export default orderSerialFiltersEntity;
