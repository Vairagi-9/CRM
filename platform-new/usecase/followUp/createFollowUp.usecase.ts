import type { CreateFollowUpInput } from "../../types/followUp.types";
import {
  canAccessScopedContact,
  getContactUpdateAccess,
} from "../../utils/contactAccess";
import { resolveFollowUpContactById } from "../../utils/contactLookup";
import { canUpdateFileContactStatus } from "../importFile/importFileStatus";
import {
  isFileContactType,
  isLeadContactType,
  parseFollowUpContactType,
} from "../../utils/contactType";
import {
  notifyFollowUpStatusChanged,
  resolveLeadNotificationUserIds,
} from "../lead/leadNotifications";
import { sendManagerNotification } from "../notification";

const toDateOrNull = (value: Date | string | null | undefined) => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toTimestamp = (value: Date | string | null | undefined) => {
  const date = toDateOrNull(value);
  return date ? date.getTime() : null;
};

const normalizeText = (value: string | null | undefined) => {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed || null;
};

const DOCUMENT_REQUIRED_STATUSES = new Set<string>();

const isCancelledStatus = (value: unknown) => String(value ?? "").trim() === "cancelled";

const normalizeFiles = (value: unknown) => {
  if (value === undefined || value === null) {
    return [];
  }

  const values = Array.isArray(value) ? value : [value];
  return values
    .flatMap((item) => String(item).split(/[,\n;\r]+/))
    .map((item) => item.trim())
    .filter(Boolean);
};

const createFollowUpUsecase = ({
  followUpModel,
  contactModel,
  fileContactModel,
  leadModel,
  userModel,
  sendNotificationsUsecase,
  NotFoundError,
  ValidationError,
  AuthorizationError,
  logger,
}: any) => {
  return async (payload: CreateFollowUpInput, currentUser: { id: string; role?: string; permissions?: string[] }) => {
    const requestedContactType = payload.contact_type
      ? parseFollowUpContactType(payload.contact_type)
      : undefined;
    const isLeadTarget = requestedContactType ? isLeadContactType(requestedContactType) : false;

    const resolvedTarget = isLeadTarget
      ? {
          contact: await leadModel.findById(payload.contact_id),
          contactType: "lead" as const,
        }
      : await resolveFollowUpContactById(
          contactModel,
          fileContactModel,
          payload.contact_id,
          payload.contact_type,
        );

    const { contact, contactType } = resolvedTarget;

    if (!contact) {
      throw new NotFoundError("Contact");
    }

    if (isLeadContactType(contactType)) {
      const permissions = currentUser?.permissions || [];
      const canUpdateLead =
        permissions.includes("*") ||
        permissions.includes("lead:update:all") ||
        permissions.includes("lead:manage");

      if (!canUpdateLead) {
        // Check accessibility for regular users
        const accessibility = Array.isArray(contact.accessibility) ? contact.accessibility : [];
        const hasAccess =
          accessibility.includes("all") ||
          contact.created_by === currentUser.id ||
          (accessibility.includes("selected") && accessibility.includes(currentUser.id));

        if (!hasAccess) {
          throw new AuthorizationError("You do not have permission to add follow ups for this lead.");
        }
      }
    } else if (isFileContactType(contactType)) {
      const permissions = currentUser?.permissions || [];
      const canUpdateFileContact =
        permissions.includes("*") ||
        permissions.includes("file-contact:update:all") ||
        permissions.includes("file-contact:manage");

      if (!canUpdateFileContact) {
        // Check ownership for regular users
        if (contact.created_by !== currentUser.id) {
          throw new AuthorizationError("You do not have permission to add follow ups for this file contact.");
        }
      }
    } else {
      const { canUpdateAll, canUpdateScoped } = getContactUpdateAccess(currentUser);
      if (
        !canUpdateAll &&
        (!canUpdateScoped || !canAccessScopedContact(contactType, contact, currentUser))
      ) {
        throw new AuthorizationError("You do not have permission to add follow ups for this contact.");
      }
    }

    const followUpDate = toDateOrNull(payload.follow_up_date);
    const nextFollowUpDate = toDateOrNull(payload.next_follow_up_date);
    const closingDate = toDateOrNull(payload.closing_date);

    if (payload.follow_up_date && !followUpDate) {
      throw new ValidationError("Invalid follow up date");
    }

    if (payload.next_follow_up_date && !nextFollowUpDate) {
      throw new ValidationError("Invalid next follow up date");
    }

    if (payload.closing_date && !closingDate) {
      throw new ValidationError("Invalid closing date");
    }

    if (followUpDate && nextFollowUpDate && nextFollowUpDate < followUpDate) {
      throw new ValidationError("Next follow up date must be greater than or equal to follow up date");
    }

    if (followUpDate && closingDate && closingDate < followUpDate) {
      throw new ValidationError("Closing date must be greater than or equal to follow up date");
    }

    const latestFollowUp = await followUpModel.findLatestByContact(
      payload.contact_id,
      contactType,
    );
    const currentStatus = latestFollowUp?.status ?? contact?.status ?? null;

    const normalizedFollowUp = {
      contact_id: payload.contact_id,
      contact_type: contactType,
      status: payload.status ?? latestFollowUp?.status ?? "new",
      follow_up_date:
        payload.follow_up_date !== undefined
          ? followUpDate
          : (latestFollowUp?.follow_up_date ?? null),
      next_follow_up_date:
        payload.next_follow_up_date !== undefined
          ? nextFollowUpDate
          : (latestFollowUp?.next_follow_up_date ?? null),
      closing_date:
        payload.closing_date !== undefined
          ? closingDate
          : (latestFollowUp?.closing_date ?? null),
      follow_up_type:
        payload.follow_up_type !== undefined
          ? (payload.follow_up_type ?? null)
          : (latestFollowUp?.follow_up_type ?? null),
      title:
        payload.title !== undefined
          ? normalizeText(payload.title)
          : (latestFollowUp?.title ?? null),
      description:
        payload.description !== undefined
          ? normalizeText(payload.description)
          : (latestFollowUp?.description ?? null),
      files:
        payload.files !== undefined
          ? normalizeFiles(payload.files)
          : normalizeFiles(latestFollowUp?.files),
    };

    if (
      isCancelledStatus(currentStatus) &&
      !isCancelledStatus(normalizedFollowUp.status)
    ) {
      throw new ValidationError("Status is cancelled and cannot be changed again.");
    }

    if (
      isFileContactType(contactType) &&
      !canUpdateFileContactStatus(
        typeof contact?.status === "string" ? contact.status : null,
        normalizedFollowUp.status,
      )
    ) {
      throw new ValidationError(
        "File contact status can only be new, tellicalling, follow_up, hold, or cancelled. Please continue later stages from the lead.",
      );
    }

    // No longer requiring documents for any follow up status

    if (
      normalizedFollowUp.status === "hold" &&
      !normalizeText(normalizedFollowUp.description)
    ) {
      throw new ValidationError("Description is required when status is hold");
    }

    if (
      latestFollowUp &&
      normalizedFollowUp.status === latestFollowUp.status &&
      toTimestamp(normalizedFollowUp.follow_up_date) === toTimestamp(latestFollowUp.follow_up_date) &&
      toTimestamp(normalizedFollowUp.next_follow_up_date) === toTimestamp(latestFollowUp.next_follow_up_date) &&
      toTimestamp(normalizedFollowUp.closing_date) === toTimestamp(latestFollowUp.closing_date) &&
      normalizedFollowUp.follow_up_type === (latestFollowUp.follow_up_type ?? null) &&
      normalizedFollowUp.title === (latestFollowUp.title ?? null) &&
      normalizedFollowUp.description === (latestFollowUp.description ?? null) &&
      JSON.stringify(normalizedFollowUp.files) === JSON.stringify(normalizeFiles(latestFollowUp.files))
    ) {
      logger.info("No follow up changes detected", {
        userId: currentUser.id,
        contactId: payload.contact_id,
        contactType,
        followUpId: latestFollowUp.id,
      });

      return {
        data: latestFollowUp,
        message: "No changes detected",
        created: false,
      };
    }

    const followUp = await followUpModel.create({
      ...normalizedFollowUp,
      created_by: currentUser.id,
      updated_by: currentUser.id,
    });

    // Sync status ONLY to the specific entity that the follow-up is for
    // - If follow-up is for a LEAD → Update ONLY that lead's status
    // - If follow-up is for a FILE_CONTACT → Update ONLY that file_contact's status
    // - If follow-up is for ORGANIZATION/MY_CONTACT → No sync (they don't have status columns)
    // IMPORTANT: Lead status and file_contact status remain independent
    
    if (isLeadContactType(contactType)) {
      // Update the lead's status
      await leadModel.syncStatus(
        payload.contact_id,
        normalizedFollowUp.status,
        currentUser.id,
      );
      logger.info("Lead status synced from follow-up", {
        leadId: payload.contact_id,
        status: normalizedFollowUp.status,
      });
    } else if (isFileContactType(contactType)) {
      // Update the file_contact's status
      await fileContactModel.syncStatus(
        payload.contact_id,
        normalizedFollowUp.status,
        currentUser.id,
      );
      logger.info("File contact status synced from follow-up", {
        fileContactId: payload.contact_id,
        status: normalizedFollowUp.status,
      });
    }
    // Note: organization and my_contact don't have status columns
    // Their status is derived from follow_ups via LATERAL JOIN

    logger.info("Follow up created successfully", {
      userId: currentUser.id,
      contactId: payload.contact_id,
      contactType,
    });

    // Send notification about status change
    try {
      const contactName = String(
        contact?.name ?? contact?.contact_name ?? "A contact",
      ).trim() || "A contact";

      const recipientUserIds: string[] = [];

      if (isLeadContactType(contactType)) {
        // For leads: notify creator, assigned users, and users with accessibility.
        const lead = contact;
        if (lead?.created_by) {
          recipientUserIds.push(String(lead.created_by));
        }
        const leadNotificationUserIds = await resolveLeadNotificationUserIds({
          accessibility: lead?.accessibility,
          assignedUsers: lead?.assigned_users,
          userModel,
        });
        leadNotificationUserIds.forEach((recipientUserId) => {
          recipientUserIds.push(recipientUserId);
        });
      } else {
        // For organization / my_contact / file_contact:
        // notify the follow-up creator (the person who owns this follow-up)
        if (followUp?.created_by) {
          recipientUserIds.push(String(followUp.created_by));
        }
      }

      if (recipientUserIds.length > 0) {
        await notifyFollowUpStatusChanged({
          contactName,
          contactId: payload.contact_id,
          contactType,
          status: normalizedFollowUp.status,
          followUpId: followUp.id,
          recipientUserIds,
          sendNotificationsUsecase,
          actorUserId: currentUser.id,
          userModel,
          extraData: isLeadContactType(contactType)
            ? {
                importFileId: contact?.import_file_id ?? null,
                fromStatus: latestFollowUp?.status ?? null,
                toStatus: normalizedFollowUp.status,
              }
            : undefined,
        });
      }

      // Notify the actor's manager about the follow-up status change
      // (fires independently — even if no other users need to be notified)
      const formattedStatus = normalizedFollowUp.status
        .replaceAll("_", " ")
        .replace(/\b\w/g, (c: string) => c.toUpperCase());

      // Capture the previous status for the "from → to" message
      const previousStatus = latestFollowUp?.status ?? null;
      const formattedPreviousStatus = previousStatus
        ? previousStatus.replaceAll("_", " ").replace(/\b\w/g, (c: string) => c.toUpperCase())
        : null;

      const statusChangeText = formattedPreviousStatus
        ? `from "${formattedPreviousStatus}" to "${formattedStatus}"`
        : `to "${formattedStatus}"`;

      await sendManagerNotification({
        actorUserId: currentUser.id,
        userModel,
        sendNotificationsUsecase,
        title: "Follow Up Status Updated (Team)",
        body: `${contactName}'s follow up status was changed ${statusChangeText} by {actorName}.`,
        data: {
          type: "follow_up_status_changed",
          followUpId: followUp.id,
          contactId: payload.contact_id,
          contactType,
          ...(isLeadContactType(contactType) ? { leadId: payload.contact_id } : {}),
          ...(isLeadContactType(contactType) && contact?.import_file_id ? { importFileId: contact.import_file_id } : {}),
          fromStatus: previousStatus,
          toStatus: normalizedFollowUp.status,
        },
        existingRecipientIds: recipientUserIds,
        logger,
      });
    } catch (notifyError: any) {
      logger.error("Failed to send follow up status notification", {
        error: notifyError?.message,
        contactId: payload.contact_id,
        contactType,
      });
    }

    return {
      data: followUp,
      message: "Follow up created successfully",
      created: true,
    };
  };
};

export default createFollowUpUsecase;
