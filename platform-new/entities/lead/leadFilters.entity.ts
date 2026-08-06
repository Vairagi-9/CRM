const LEAD_STATUS_VALUES = new Set([
  "new",
  "tellicalling",
  "follow_up",
  "technical_offer",
  "commercial_offer",
  "negotiation",
  "converted",
  "hold",
  "cancelled",
]);

const ACCESSIBILITY_VALUES = new Set(["all", "me", "selected"]);
const LEAD_PRIORITY_VALUES = new Set(["low", "medium", "high"]);
const BOOLEAN_STRING_VALUES = new Set(["true", "false"]);

const leadFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "search",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "Search query cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "status",
        query: true,
        nullable: true,
        message: "Invalid lead status",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && LEAD_STATUS_VALUES.has(value),
        ],
      },
      {
        name: "assigned_to",
        query: true,
        nullable: true,
        message: "assigned_to must be a valid UUID",
        customValidators: [
          (value: unknown) => {
            if (typeof value !== "string") return false;
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            return uuidRegex.test(value);
          },
        ],
      },
      {
        name: "created_by",
        query: true,
        nullable: true,
        message: "created_by must be a valid UUID",
        customValidators: [
          (value: unknown) => {
            if (typeof value !== "string") return false;
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            return uuidRegex.test(value);
          },
        ],
      },
      {
        name: "accessible_to_user_id",
        query: true,
        nullable: true,
        message: "accessible_to_user_id must be a valid UUID",
        customValidators: [
          (value: unknown) => {
            if (typeof value !== "string") return false;
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            return uuidRegex.test(value);
          },
        ],
      },
      {
        name: "priority",
        query: true,
        nullable: true,
        message: "Invalid lead priority",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && LEAD_PRIORITY_VALUES.has(value),
        ],
      },
      {
        name: "contact_type",
        query: true,
        nullable: true,
        maxLength: 50,
        message: "Contact type must be a valid value",
      },
      {
        name: "company_id",
        query: true,
        nullable: true,
        message: "company_id must be a valid UUID",
        customValidators: [
          (value: unknown) => {
            if (typeof value !== "string") return false;
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            return uuidRegex.test(value);
          },
        ],
      },
      {
        name: "company_name",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "Company name cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "city",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "City cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "state",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "State cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "designation",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "Designation cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "has_email",
        query: true,
        nullable: true,
        message: "has_email must be true or false",
        customValidators: [(value: unknown) => typeof value === "string" && BOOLEAN_STRING_VALUES.has(value)],
      },
      {
        name: "has_phone",
        query: true,
        nullable: true,
        message: "has_phone must be true or false",
        customValidators: [(value: unknown) => typeof value === "string" && BOOLEAN_STRING_VALUES.has(value)],
      },
      {
        name: "is_transferred",
        query: true,
        nullable: true,
        message: "is_transferred must be true or false",
        customValidators: [(value: unknown) => typeof value === "string" && BOOLEAN_STRING_VALUES.has(value)],
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      {
        name: "created_at",
        query: true,
        mandatory: false,
        message: "Created at date must be a valid date",
      },
      {
        name: "created_at_from",
        query: true,
        mandatory: false,
        message: "Created from date must be a valid date",
      },
      {
        name: "created_at_to",
        query: true,
        mandatory: false,
        message: "Created to date must be a valid date",
      },
      {
        name: "start_date",
        query: true,
        mandatory: false,
        message: "Start date must be a valid date",
      },
      {
        name: "end_date",
        query: true,
        mandatory: false,
        message: "End date must be a valid date",
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "accessibility",
        query: true,
        nullable: true,
        message: "Accessibility must be an array of 'all', 'me', or 'selected'",
        customValidators: [
          (value: unknown) => {
            if (!value) return true;
            if (!Array.isArray(value)) return false;
            return value.every((v) => typeof v === "string" && ACCESSIBILITY_VALUES.has(v));
          },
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

export default leadFiltersEntity;
