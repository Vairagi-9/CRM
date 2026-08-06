const COMPANY_LOGO_DOCUMENT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const COMPANY_LOGO_URL_PATTERN =
  /^https?:\/\/.+\.(?:jpe?g|png)(?:\?.*)?$/i;

const isStringArray = (value: unknown) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const hasUniqueNormalizedValues = (
  values: string[],
  normalize: (value: string) => string,
) => new Set(values.map(normalize)).size === values.length;

const normalizePhoneNumber = (phone: string) => {
  const digitsOnly = phone.replace(/\D/g, "");

  if (digitsOnly.length === 12 && digitsOnly.startsWith("91")) {
    return digitsOnly.slice(2);
  }

  if (digitsOnly.length === 11 && digitsOnly.startsWith("0")) {
    return digitsOnly.slice(1);
  }

  return digitsOnly;
};

const isSequentialPhoneNumber = (phone: string) => {
  let isAscending = true;
  let isDescending = true;

  for (let index = 1; index < phone.length; index += 1) {
    const previous = Number(phone[index - 1]);
    const current = Number(phone[index]);

    if (current !== previous + 1) isAscending = false;
    if (current !== previous - 1) isDescending = false;
  }

  return isAscending || isDescending;
};

const isValidPhoneNumber = (phone: string) => {
  const normalizedPhone = normalizePhoneNumber(phone);

  if (!/^\d{10}$/.test(normalizedPhone)) return false;
  if (/^(\d)\1{9}$/.test(normalizedPhone)) return false;
  if (isSequentialPhoneNumber(normalizedPhone)) return false;
  return true;
};

const isEmailArray = (value: unknown) =>
  Array.isArray(value) &&
  hasUniqueNormalizedValues(value, (item) => item.trim().toLowerCase()) &&
  value.every(
    (item) =>
      typeof item === "string" &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.trim()),
  );

const isPhoneArray = (value: unknown) =>
  Array.isArray(value) &&
  hasUniqueNormalizedValues(value, (item) => normalizePhoneNumber(item.trim())) &&
  value.every(
    (item) =>
      typeof item === "string" &&
      isValidPhoneNumber(item.trim()),
  );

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

  return /^\d{6}$/.test(normalized);
};

const isCompanyAddress = (value: unknown) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;

  const address = value as Record<string, unknown>;
  const fields = [
    "address_line_1",
    "address_line_2",
    "city",
    "state",
    "pin_code",
  ];

  return fields.every(
    (field) => address[field] === undefined || typeof address[field] === "string",
  );
};

const isValidCompanyLogoReference = (value: string) => {
  const normalized = value.trim();
  if (!normalized) return true;

  return (
    COMPANY_LOGO_DOCUMENT_ID_PATTERN.test(normalized) ||
    COMPANY_LOGO_URL_PATTERN.test(normalized)
  );
};

const updateCompanyCrudEntityFactory = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "name",
        nullable: true,
        maxLength: 255,
        message: "Company name cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "website",
        nullable: true,
        maxLength: 255,
        message: "Website cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "logo",
        nullable: true,
        maxLength: 2048,
        message: "Logo cannot exceed 2048 characters",
        isHTML: true,
        customValidators: [(value: string) => isValidCompanyLogoReference(value)],
      },
      {
        name: "address_line_1",
        nullable: true,
        maxLength: 255,
        message: "Address line 1 cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "address_line_2",
        nullable: true,
        maxLength: 255,
        message: "Address line 2 cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "city",
        nullable: true,
        maxLength: 120,
        message: "City cannot exceed 120 characters",
        isHTML: true,
      },
      {
        name: "state",
        nullable: true,
        maxLength: 120,
        message: "State cannot exceed 120 characters",
        isHTML: true,
      },
      {
        name: "pin_code",
        nullable: true,
        maxLength: 20,
        message: "Pin code cannot exceed 20 characters",
        isHTML: true,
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
        customValidators: [(value: unknown) => isCompanyAddress(value)],
      },
    ],
    validations,
  );

  ExpressValidator.fieldExistsValidator(
    [
      {
        name: "emails",
        nullable: true,
        message: "Emails must be an array of unique valid email addresses",
        customValidators: [(value: unknown) => value === undefined || isEmailArray(value)],
      },
      {
        name: "phones",
        nullable: true,
        message: "Phones must be an array of unique valid phone numbers",
        customValidators: [(value: unknown) => value === undefined || isPhoneArray(value)],
      },
      {
        name: "website",
        nullable: true,
        message: "Website must be a valid URL",
        customValidators: [(value: unknown) => isValidWebsite(value)],
      },
      {
        name: "pin_code",
        nullable: true,
        message: "Pin code must be a valid 6-digit postal code",
        customValidators: [(value: unknown) => isValidPinCode(value)],
      },
      {
        name: "address.pin_code",
        nullable: true,
        message: "Pin code must be a valid 6-digit postal code",
        customValidators: [(value: unknown) => isValidPinCode(value)],
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "emails",
        nullable: true,
        message: "Emails must be an array",
        customValidators: [(value: unknown) => value === undefined || isStringArray(value)],
      },
      {
        name: "phones",
        nullable: true,
        message: "Phones must be an array",
        customValidators: [(value: unknown) => value === undefined || isStringArray(value)],
      },
    ],
    validations,
  );

  return validations;
};

export default updateCompanyCrudEntityFactory;
