const FILE_CONTACT_STATUS_VALUES = new Set([
  "new",
  "tellicalling",
  "follow_up",
  "hold",
  "cancelled",
]);

const BOOLEAN_QUERY_VALUES = new Set(["true", "false"]);
const ISO_DATE_QUERY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const optionalTrimmedString = (
  ExpressValidator: any,
  validations: any[],
  name: string,
  message: string,
  maxLength = 100,
) => {
  ExpressValidator.stringValidator(
    [
      {
        name,
        query: true,
        nullable: true,
        maxLength,
        message,
        isHTML: true,
      },
    ],
    validations,
  );
};

const fileContactFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  optionalTrimmedString(ExpressValidator, validations, "search", "Search query cannot exceed 100 characters");
  optionalTrimmedString(ExpressValidator, validations, "company_name", "Company name filter cannot exceed 100 characters");
  optionalTrimmedString(ExpressValidator, validations, "city", "City filter cannot exceed 100 characters");
  optionalTrimmedString(ExpressValidator, validations, "state", "State filter cannot exceed 100 characters");
  optionalTrimmedString(ExpressValidator, validations, "designation", "Designation filter cannot exceed 100 characters");

  ExpressValidator.stringValidator(
    [
      {
        name: "status",
        query: true,
        nullable: true,
        message: "Invalid status",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && FILE_CONTACT_STATUS_VALUES.has(value),
        ],
      },
      {
        name: "company_id",
        query: true,
        nullable: true,
        message: "Invalid company ID",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value),
        ],
      },
      {
        name: "created_by",
        query: true,
        nullable: true,
        message: "Invalid creator ID",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value),
        ],
      },
      {
        name: "start_date",
        query: true,
        nullable: true,
        message: "Invalid start date",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" &&
            (ISO_DATE_QUERY_REGEX.test(value) || !Number.isNaN(Date.parse(value))),
        ],
      },
      {
        name: "end_date",
        query: true,
        nullable: true,
        message: "Invalid end date",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" &&
            (ISO_DATE_QUERY_REGEX.test(value) || !Number.isNaN(Date.parse(value))),
        ],
      },
      {
        name: "has_email",
        query: true,
        nullable: true,
        message: "has_email must be true or false",
        customValidators: [
          (value: unknown) => typeof value === "string" && BOOLEAN_QUERY_VALUES.has(value),
        ],
      },
      {
        name: "has_phone",
        query: true,
        nullable: true,
        message: "has_phone must be true or false",
        customValidators: [
          (value: unknown) => typeof value === "string" && BOOLEAN_QUERY_VALUES.has(value),
        ],
      },
      {
        name: "is_transferred_to_lead",
        query: true,
        nullable: true,
        message: "is_transferred_to_lead must be true or false",
        customValidators: [
          (value: unknown) => typeof value === "string" && BOOLEAN_QUERY_VALUES.has(value),
        ],
      },
    ],
    validations,
  );

  ExpressValidator.numberValidator(
    [
      {
        name: "page",
        query: true,
        nullable: true,
        min: 1,
        message: "Page must be a positive integer",
      },
      {
        name: "limit",
        query: true,
        nullable: true,
        min: 1,
        max: 100,
        message: "Limit must be between 1 and 100",
      },
    ],
    validations,
  );

  return validations;
};

export default fileContactFiltersEntity;
