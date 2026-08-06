import type { ContactType } from "../types/contact.types";

interface CurrentUserLike {
  id: string;
  role?: string;
  permissions?: string[];
}

interface ContactAccessTarget {
  assigned_to?: string | null;
  created_by?: string | null;
  accessibility?: string[] | null;
}

const ADMIN_ROLES = new Set(["super_admin"]);

const getPermissions = (currentUser: CurrentUserLike) =>
  Array.isArray(currentUser?.permissions) ? currentUser.permissions : [];

const normalizeId = (value: unknown) =>
  String(value ?? "").trim().toLowerCase();

const normalizeAccessibilityValues = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value
      .map((item) => normalizeId(item))
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .replace(/^\{|\}$/g, "")
      .split(",")
      .map((item) => normalizeId(item.replace(/^"|"$/g, "")))
      .filter(Boolean);
  }

  return [];
};

export const getContactReadAccess = (currentUser: CurrentUserLike) => {
  const permissions = getPermissions(currentUser);
  const canReadAll =
    ADMIN_ROLES.has(currentUser?.role ?? "") ||
    permissions.includes("*") ||
    permissions.includes("contact:manage");
  const canReadScoped =
    canReadAll ||
    permissions.includes("contact:read") ||
    permissions.includes("contact:read:assigned");

  return { canReadAll, canReadScoped };
};

// contact:delete — for my_contacts table (role-aware)
export const getContactDeleteAccess = (currentUser: CurrentUserLike) => {
  const permissions = getPermissions(currentUser);
  const canDelete =
    ADMIN_ROLES.has(currentUser?.role ?? "") ||
    permissions.includes("*") ||
    permissions.includes("contact:delete") ||
    permissions.includes("contact:manage");

  return { canDelete };
};

// contact:or:delete — for organization contacts table
// NO role bypass — explicit permission required even for super_admin
export const canDeleteOrganizationContact = (currentUser: CurrentUserLike) => {
  const permissions = getPermissions(currentUser);
  return permissions.includes("contact:or:delete");
};

export const getContactUpdateAccess = (currentUser: CurrentUserLike) => {
  const permissions = getPermissions(currentUser);
  const canUpdateAll =
    ADMIN_ROLES.has(currentUser?.role ?? "") ||
    permissions.includes("*") ||
    permissions.includes("contact:update") ||
    permissions.includes("contact:manage");
  const canUpdateScoped =
    canUpdateAll || permissions.includes("contact:update:assigned");

  return { canUpdateAll, canUpdateScoped };
};

export const canAccessScopedContact = (
  contactType: ContactType,
  contact: ContactAccessTarget,
  currentUser: CurrentUserLike,
) => {
  if (contactType === "my_contact") {
    const currentUserId = normalizeId(currentUser.id);
    const createdBy = normalizeId(contact.created_by);
    const accessibility = normalizeAccessibilityValues(contact.accessibility);

    return (
      createdBy === currentUserId ||
      accessibility.includes(currentUserId)
    );
  }

  return normalizeId(contact.assigned_to) === normalizeId(currentUser.id);
};

export const canReadScopedContact = (
  contactType: ContactType,
  contact: ContactAccessTarget,
  currentUser: CurrentUserLike,
) => {
  if (contactType === "my_contact") {
    const currentUserId = normalizeId(currentUser.id);
    const createdBy = normalizeId(contact.created_by);
    const accessibility = normalizeAccessibilityValues(contact.accessibility);

    return (
      createdBy === currentUserId ||
      accessibility.includes(currentUserId)
    );
  }

  return true;
};
