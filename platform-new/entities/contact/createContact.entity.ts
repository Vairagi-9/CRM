import { body } from "express-validator";
const UUID_V1_TO_V8_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
import {
  isMyContactType,
  isSupportedContactType,
  normalizeContactType,
} from "../../utils/contactType";

const CONTACT_STATUS_VALUES = new Set([
  "new",
  "tellicalling",
  "follow_up",
  "converted",
  "technical_offer",
  "cancelled",
]);

const hasUniqueNormalizedValues = (
  values: string[],
  normalize: (value: string) => string,
) => new Set(values.map(normalize)).size === values.length;

const hasNonEmptyTrimmedString = (value: unknown) =>
  typeof value === "string" && value.trim().length > 0;

const isValidWebsite = (value: unknown) => {
  if (value === undefined) return true;
  if (typeof value !== "string") return false;

  const normalized = value.trim();
  if (!normalized) return true;

  try {
    const url = new URL(normalized);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const isValidPinCode = (value: unknown) => {
  if (value === undefined) return true;
  if (typeof value !== "string") return false;

  const normalized = value.trim();
  if (!normalized) return true;

  return /^\d{6}$/.test(normalized) || /^(?=.*[A-Za-z])[A-Za-z0-9\s-]{3,12}$/.test(normalized);
};

const hasValidAddressShape = (value: unknown) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;

  const address = value as Record<string, unknown>;
  const fields = ["city", "state", "pin_code"];
  return fields.every(
    (field) =>
      address[field] === undefined ||
      address[field] === null ||
      typeof address[field] === "string",
  );
};

const isContactAddress = (value: unknown) => {
  return hasValidAddressShape(value);
};

const isCompanyDetails = (value: unknown) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;

  const details = value as Record<string, unknown>;
  if (!isValidWebsite(details.website)) return false;
  if (details.address !== undefined && !isContactAddress(details.address)) return false;
  return true;
};

const isMetadataValue = (value: unknown) =>
  (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  ) || (
    Array.isArray(value) &&
    value.every((item) => item !== null && typeof item === "object" && !Array.isArray(item))
  );

const isUuidArray = (value: unknown) =>
  Array.isArray(value) &&
  new Set(value.map((item) => String(item))).size === value.length &&
  value.every(
    (item) => typeof item === "string" && UUID_V1_TO_V8_REGEX.test(item),
  );

const createContactEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  validations.push(
    body()
      .custom((_, { req }) =>
        hasNonEmptyTrimmedString(req.body?.name ?? req.body?.first_name),
      )
      .withMessage("Name is required"),
  );

  ExpressValidator.fieldExistsValidator(
    [
      {
        name: "company_name",
        nullable: true,
        message: "Company name must be a valid string",
        customValidators: [
          (value: unknown) => value === undefined || hasNonEmptyTrimmedString(value),
        ],
      },
    ],
    validations,
  );

  validations.push(
    body()
      .custom((_, { req }) => hasNonEmptyTrimmedString(req.body?.company_name))
      .withMessage("Company name is required")
      .custom((_, { req }) => {
        const resolvedContactType = normalizeContactType(
          req.body?.contact_type ?? req.body?.flag,
        );

        if (isMyContactType(resolvedContactType)) {
          return true;
        }

        return hasNonEmptyTrimmedString(req.body?.company_name);
      })
      .withMessage("Company name is required for organization contacts"),
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "contact_type",
        nullable: true,
        message: "Contact type must be organization or my_contact",
        customValidators: [(value: unknown) => isSupportedContactType(value)],
      },
      {
        name: "name",
        nullable: true,
        maxLength: 150,
        message: "Name cannot exceed 150 characters",
        isHTML: true,
      },
      {
        name: "first_name",
        nullable: true,
        maxLength: 150,
        message: "First name cannot exceed 150 characters",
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
        name: "description",
        nullable: true,
        maxLength: 2000,
        message: "Description cannot exceed 2000 characters",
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
        name: "source",
        nullable: true,
        message: "Source must be file or form",
        customValidators: [
          (value: unknown) => value === "file" || value === "form",
        ],
      },
      {
        name: "status",
        nullable: true,
        message: "Invalid contact status",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && CONTACT_STATUS_VALUES.has(value),
        ],
      },
    ],
    validations,
  );

  ExpressValidator.objectValidator(
    [
      {
        name: "address",
        nullable: true,
        message: "Address must be a valid object",
        customValidators: [(value: unknown) => hasValidAddressShape(value)],
      },
      {
        name: "company_details",
        nullable: true,
        message: "Company details must be a valid object",
        customValidators: [(value: unknown) => isCompanyDetails(value)],
      },
    ],
    validations,
  );

  validations.push(
    body("metadata")
      .optional({ nullable: true })
      .custom((value: unknown) => isMetadataValue(value))
      .withMessage("Metadata must be a valid JSON object or array of objects"),
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "accessibility",
        nullable: true,
        message: "Accessibility must be an array of valid user IDs",
        customValidators: [(value: unknown) => value == null || isUuidArray(value)],
      },
      {
        name: "phone_numbers",
        nullable: true,
        minLength: 1,
        maxLength: 20,
        message: "Phone numbers must be an array of valid phone numbers",
        customValidators: [
          (value: unknown) =>
            Array.isArray(value) &&
            value.every((item) => typeof item === "string") &&
            hasUniqueNormalizedValues(value as string[], (item) => item.trim()),
        ],
      },
      {
        name: "emails",
        nullable: true,
        minLength: 1,
        maxLength: 20,
        message: "Emails must be an array of valid email addresses",
        customValidators: [
          (value: unknown) =>
            Array.isArray(value) &&
            value.every((item) => typeof item === "string") &&
            hasUniqueNormalizedValues(value as string[], (item) => item.trim().toLowerCase()),
        ],
      },
      {
        name: "company_details.emails",
        nullable: true,
        minLength: 1,
        maxLength: 20,
        message: "Company emails must be an array of valid email addresses",
        customValidators: [
          (value: unknown) =>
            Array.isArray(value) &&
            value.every((item) => typeof item === "string") &&
            hasUniqueNormalizedValues(value as string[], (item) => item.trim().toLowerCase()),
        ],
      },
      {
        name: "company_details.phones",
        nullable: true,
        minLength: 1,
        maxLength: 20,
        message: "Company phones must be an array of valid phone numbers",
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

  ExpressValidator.mobileNumberValidator(
    [
      {
        name: "phone_number",
        nullable: true,
        message: "Missing or invalid phone number.",
      },
      {
        name: "phone_numbers.*",
        nullable: true,
        message: "Missing or invalid phone number.",
      },
      {
        name: "company_details.phones.*",
        nullable: true,
        message: "Missing or invalid company phone number.",
      },
    ],
    validations,
  );

  ExpressValidator.emailValidator(
    [
      {
        name: "email",
        nullable: true,
        message: "Missing or invalid email address.",
      },
      {
        name: "emails.*",
        nullable: true,
        message: "Missing or invalid email address.",
      },
      {
        name: "company_details.emails.*",
        nullable: true,
        message: "Missing or invalid company email address.",
      },
    ],
    validations,
  );

  ExpressValidator.fieldExistsValidator(
    [
      {
        name: "company_details.address",
        nullable: true,
        message: "Company address must be a valid object",
        customValidators: [(value: unknown) => isContactAddress(value)],
      },
      {
        name: "company_details.website",
        nullable: true,
        message: "Company website must be a valid URL",
        customValidators: [(value: unknown) => isValidWebsite(value)],
      },
      {
        name: "address.pin_code",
        nullable: true,
        message: "Pin code must be a valid postal code",
        customValidators: [(value: unknown) => isValidPinCode(value)],
      },
      {
        name: "company_details.address.pin_code",
        nullable: true,
        message: "Company pin code must be a valid postal code",
        customValidators: [(value: unknown) => isValidPinCode(value)],
      },
    ],
    validations,
  );
  return validations;
};

export default createContactEntity;
