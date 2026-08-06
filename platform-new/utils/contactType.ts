import type { ContactType } from "../types/contact.types";
import type { FollowUpContactType } from "../types/followUp.types";

export const MY_CONTACT_TYPE: ContactType = "my_contact";
export const DEFAULT_CONTACT_TYPE: ContactType = MY_CONTACT_TYPE;
export const ORGANIZATION_CONTACT_TYPE: ContactType = "organization";
export const LEAD_CONTACT_TYPE: ContactType = "lead";
export const FILE_CONTACT_TYPE: FollowUpContactType = "file_contact";
export const LEGACY_ORGANIZATION_CONTACT_TYPE = "orgnization";

const ORGANIZATION_VALUES = new Set([
  ORGANIZATION_CONTACT_TYPE,
  LEGACY_ORGANIZATION_CONTACT_TYPE,
]);

export const normalizeContactType = (value: unknown): ContactType => {
  const parsed = parseContactType(value);
  return parsed ?? DEFAULT_CONTACT_TYPE;
};

export const parseContactType = (value: unknown): ContactType | undefined => {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === MY_CONTACT_TYPE) {
    return MY_CONTACT_TYPE;
  }

  if (ORGANIZATION_VALUES.has(normalized)) {
    return ORGANIZATION_CONTACT_TYPE;
  }

  if (normalized === LEAD_CONTACT_TYPE) {
    return LEAD_CONTACT_TYPE;
  }

  return undefined;
};

export const isSupportedContactType = (value: unknown) => {
  if (typeof value !== "string") {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return normalized === MY_CONTACT_TYPE || normalized === LEAD_CONTACT_TYPE || ORGANIZATION_VALUES.has(normalized);
};

export const normalizeFollowUpContactType = (value: unknown): FollowUpContactType => {
  const parsed = parseFollowUpContactType(value);
  return parsed ?? DEFAULT_CONTACT_TYPE;
};

export const parseFollowUpContactType = (
  value: unknown,
): FollowUpContactType | undefined => {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === FILE_CONTACT_TYPE) {
    return FILE_CONTACT_TYPE;
  }

  return parseContactType(normalized);
};

export const isSupportedFollowUpContactType = (value: unknown) => {
  if (typeof value !== "string") {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return normalized === FILE_CONTACT_TYPE || isSupportedContactType(normalized);
};

export const resolveContactTypeInput = (
  source: Record<string, unknown> | undefined | null,
): ContactType => normalizeContactType(source?.contact_type ?? source?.flag);

export const resolveContactTypeInputWithFallback = (
  source: Record<string, unknown> | undefined | null,
  fallback: ContactType,
): ContactType => {
  const rawValue = source?.contact_type ?? source?.flag;
  return rawValue === undefined || rawValue === null || rawValue === ""
    ? fallback
    : normalizeContactType(rawValue);
};

export const isMyContactType = (contactType: ContactType | FollowUpContactType) =>
  contactType === MY_CONTACT_TYPE;

export const isLeadContactType = (contactType: ContactType | FollowUpContactType) =>
  contactType === LEAD_CONTACT_TYPE;

export const isFileContactType = (contactType: FollowUpContactType) =>
  contactType === FILE_CONTACT_TYPE;
