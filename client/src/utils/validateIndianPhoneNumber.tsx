// src/utils/validation/phoneValidation.ts

export const validateIndianPhoneNumber = (value?: string) => {
  const trimmed = String(value ?? "").trim();

  if (!trimmed) return true;

  if (!/^\d+$/.test(trimmed)) {
    return "Only digits allowed";
  }

  if (trimmed.length !== 10) {
    return "Phone number must be exactly 10 digits";
  }

  if (!/^[6-9]/.test(trimmed)) {
    return "Invalid mobile number";
  }

  if (/^(\d)\1{9}$/.test(trimmed)) {
    return "Invalid mobile number";
  }

  if ("0123456789".includes(trimmed) || "9876543210".includes(trimmed)) {
    return "Invalid mobile number";
  }

  return true;
};

// Optional helper (for reuse in UI logic)
export const isValidIndianPhone = (value?: string) => {
  return validateIndianPhoneNumber(value) === true;
};