import {
  canReadScopedContact,
  getContactReadAccess,
} from "./contactAccess";
import {
  isFileContactType,
  isLeadContactType,
  isMyContactType,
} from "./contactType";

const normalizeId = (value: unknown) => String(value ?? "").trim();

const normalizeAccessibilityValues = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map(normalizeId).filter(Boolean);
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

const includesId = (values: unknown, userId: string) =>
  Array.isArray(values) && values.map(normalizeId).includes(userId);

export const assertCanAccessFollowUpComments = async ({
  followUp,
  currentUser,
  contactModel,
  fileContactModel,
  leadModel,
  userModel,
  AuthorizationError,
  NotFoundError,
  message,
}: any) => {
  const userId = normalizeId(currentUser?.id);
  const permissions = Array.isArray(currentUser?.permissions)
    ? currentUser.permissions
    : [];

  if (
    permissions.includes("*") ||
    permissions.includes("comment:manage")
  ) {
    return;
  }

  if (isLeadContactType(followUp.contact_type)) {
    const lead = await leadModel.findById(followUp.contact_id);
    if (!lead) {
      throw new NotFoundError("Lead");
    }

    const canReadLead =
      permissions.includes("lead:read:all") ||
      permissions.includes("lead:manage");

    const accessibility = normalizeAccessibilityValues(lead.accessibility);
    const hasLeadAccess =
      canReadLead ||
      accessibility.includes("all") ||
      normalizeId(lead.created_by) === userId ||
      (accessibility.includes("selected") && accessibility.includes(userId)) ||
      includesId(lead.assigned_users, userId);

    if (!hasLeadAccess) {
      throw new AuthorizationError(message);
    }

    return;
  }

  if (isFileContactType(followUp.contact_type)) {
    const fileContact = await fileContactModel.findById(followUp.contact_id);
    if (!fileContact) {
      throw new NotFoundError("File contact");
    }

    const canReadFileContact =
      permissions.includes("file-contact:read:all") ||
      permissions.includes("file-contact:manage");

    const hasFileContactAccess =
      canReadFileContact ||
      (
        permissions.includes("file-contact:read:own") &&
        normalizeId(fileContact.created_by) === userId
      );

    if (!hasFileContactAccess) {
      throw new AuthorizationError(message);
    }

    return;
  }

  const contact = await contactModel.findById(
    followUp.contact_id,
    followUp.contact_type,
  );
  if (!contact) {
    throw new NotFoundError("Contact");
  }

  const { canReadAll, canReadScoped } = getContactReadAccess(currentUser);
  if (canReadAll) {
    return;
  }

  let canRead =
    canReadScoped &&
    canReadScopedContact(followUp.contact_type, contact, currentUser);

  if (
    !canRead &&
    canReadScoped &&
    isMyContactType(followUp.contact_type) &&
    contact.created_by
  ) {
    canRead = await userModel.isUserInManagerChain(
      contact.created_by,
      currentUser.id,
    );
  }

  if (!canRead) {
    throw new AuthorizationError(message);
  }
};
