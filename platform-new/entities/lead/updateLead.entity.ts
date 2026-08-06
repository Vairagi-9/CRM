const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_ACCESSIBILITY_KEYWORDS = new Set(["all", "me", "selected"]);
const LEAD_PRIORITY_VALUES = new Set(["low", "medium", "high"]);

const isAccessibilityItem = (item: unknown) => {
  if (typeof item !== "string") return false;
  return VALID_ACCESSIBILITY_KEYWORDS.has(item) || UUID_REGEX.test(item);
};

const updateLeadEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "id",
        param: true,
        mandatory: true,
        message: "Lead ID must be a valid UUID",
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "description",
        nullable: true,
        maxLength: 5000,
        message: "Description must be a string and cannot exceed 5000 characters",
        isHTML: true,
      },
      {
        name: "priority",
        nullable: true,
        message: "Priority must be one of: low, medium, high",
        isHTML: true,
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && LEAD_PRIORITY_VALUES.has(value),
        ],
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "accessibility",
        nullable: true,
        message: "Accessibility array must contain 'all', 'me', 'selected', or valid user UUIDs",
        customValidators: [
          (value: unknown) => {
            if (!Array.isArray(value)) return false;
            return value.every((item) => isAccessibilityItem(item));
          },
        ],
      },
      {
        name: "assigned_users",
        nullable: true,
        message: "assigned_users must be an array",
      },
    ],
    validations,
  );

  ExpressValidator.uuidValidator(
    [
      {
        name: "assigned_users.*",
        nullable: true,
        message: "Each assigned user ID must be a valid UUID",
      },
    ],
    validations,
  );

  return validations;
};

export default updateLeadEntity;
