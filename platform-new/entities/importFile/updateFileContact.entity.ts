import { param } from "express-validator";
import { UUID_V1_TO_V8_REGEX } from "../validator/express-validator-wrapper";

const FILE_CONTACT_STATUS_VALUES = new Set([
  "new",
  "tellicalling",
  "follow_up",
  "hold",
  "cancelled",
]);

const hasUniqueNormalizedValues = (
  values: string[],
  normalize: (value: string) => string,
) => new Set(values.map(normalize)).size === values.length;

const isMetadataValue = (value: unknown) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

export const fileContactIdParam = [
  param("id")
    .trim()
    .notEmpty()
    .withMessage("File contact ID is required")
    .custom((value) => UUID_V1_TO_V8_REGEX.test(String(value)))
    .withMessage("File contact ID must be a valid UUID"),
];

const updateFileContactEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "name",
        nullable: true,
        minLength: 1,
        maxLength: 255,
        message: "Name must be between 1 and 255 characters",
        isHTML: true,
      },
      {
        name: "notes",
        nullable: true,
        maxLength: 2000,
        message: "Notes cannot exceed 2000 characters",
        isHTML: true,
      },
      {
        name: "company_name",
        nullable: true,
        maxLength: 255,
        message: "Company name cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "designation",
        nullable: true,
        maxLength: 150,
        message: "Designation cannot exceed 150 characters",
        isHTML: true,
      },
      {
        name: "city",
        nullable: true,
        maxLength: 100,
        message: "City cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "state",
        nullable: true,
        maxLength: 100,
        message: "State cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "pin",
        nullable: true,
        maxLength: 20,
        message: "PIN code cannot exceed 20 characters",
        isHTML: true,
      },
      {
        name: "status",
        nullable: true,
        message: "Status must be one of: new, tellicalling, follow_up, hold, cancelled",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && FILE_CONTACT_STATUS_VALUES.has(value),
        ],
      },
    ],
    validations,
  );

  ExpressValidator.uuidValidator(
    [
      {
        name: "company_id",
        nullable: true,
        message: "Company ID must be a valid UUID",
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "email",
        nullable: true,
        minLength: 0,
        maxLength: 20,
        message: "Email must be an array of valid email addresses",
        customValidators: [
          (value: unknown) =>
            Array.isArray(value) &&
            value.every((item) => typeof item === "string") &&
            hasUniqueNormalizedValues(value as string[], (item) => item.trim().toLowerCase()),
        ],
      },
      {
        name: "phone_no",
        nullable: true,
        minLength: 0,
        maxLength: 20,
        message: "Phone numbers must be an array of valid phone numbers",
        customValidators: [
          (value: unknown) =>
            Array.isArray(value) &&
            value.every((item) => typeof item === "string") &&
            hasUniqueNormalizedValues(value as string[], (item) => item.trim()),
        ],
      },
    ],
    validations,
  );

  ExpressValidator.emailValidator(
    [
      {
        name: "email.*",
        nullable: true,
        message: "Each email must be a valid email address",
      },
    ],
    validations,
  );

  ExpressValidator.mobileNumberValidator(
    [
      {
        name: "phone_no.*",
        nullable: true,
        message: "Each phone number must be valid",
      },
    ],
    validations,
  );

  ExpressValidator.objectValidator(
    [
      {
        name: "metadata",
        nullable: true,
        message: "Metadata must be a valid JSON object",
        customValidators: [(value: unknown) => isMetadataValue(value)],
      },
    ],
    validations,
  );

  return validations;
};

export default updateFileContactEntity;
