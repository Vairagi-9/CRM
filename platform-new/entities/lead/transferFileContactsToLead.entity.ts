const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_CONTACT_TYPES = new Set(["file_contact", "organization", "my_contact"]);

const VALID_ACCESSIBILITY_KEYWORDS = new Set(["all", "me", "selected"]);

const isAccessibilityItem = (item: unknown) => {
  if (typeof item !== "string") return false;
  return VALID_ACCESSIBILITY_KEYWORDS.has(item) || UUID_REGEX.test(item);
};

const transferFileContactsToLeadEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator(
    [
      {
        name: "contact_ids",
        mandatory: true,
        minLength: 1,
        message: "contact_ids must be a non-empty array",
      },
    ],
    validations,
  );

  ExpressValidator.uuidValidator(
    [
      {
        name: "contact_ids.*",
        mandatory: true,
        message: "Each contact ID must be a valid UUID",
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "contact_type",
        nullable: true,
        message: "contact_type must be file_contact, organization, or my_contact",
        isHTML: true,
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && VALID_CONTACT_TYPES.has(value),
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

export default transferFileContactsToLeadEntity;
