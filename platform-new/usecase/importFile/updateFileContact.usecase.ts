import { notifyFollowUpStatusChanged } from "../lead/leadNotifications";
import { sendManagerNotification } from "../notification";

const updateFileContactUsecase = ({
  fileContactModel,
  companyCrudModel,
  userModel,
  sendNotificationsUsecase,
  ValidationError,
  NotFoundError,
  AuthorizationError,
  logger,
}: any) => {
  const ALLOWED_UPDATE_FIELDS = new Set([
    "name",
    "notes",
    "company_id",
    "company_name",
    "email",
    "phone_no",
    "designation",
    "city",
    "state",
    "pin",
    "metadata",
    "status",
  ]);

  const hasUpdateAllAccess = (userPermissions: string[] = []) => {
    return (
      userPermissions.includes("*") ||
      userPermissions.includes("file-contact:update:all") ||
      userPermissions.includes("file-contact:manage")
    );
  };

  return async (
    fileContactId: string,
    data: any,
    currentUser: any,
  ) => {
    const userId = currentUser?.id;
    const permissions = currentUser?.permissions || [];

    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    logger.info("Updating file contact", {
      userId,
      fileContactId,
      updateFields: Object.keys(data),
    });

    const payloadKeys = Object.keys(data || {});
    if (!payloadKeys.length) {
      throw new ValidationError("No fields provided for update");
    }

    const disallowedKeys = payloadKeys.filter((key) => !ALLOWED_UPDATE_FIELDS.has(key));
    if (disallowedKeys.length) {
      throw new ValidationError(
        `Invalid update fields: ${disallowedKeys.join(", ")}`,
      );
    }

    const fileContact = await fileContactModel.findById(fileContactId);
    if (!fileContact) {
      throw new NotFoundError("File contact not found or has been deleted");
    }

    const canUpdateAll = hasUpdateAllAccess(permissions);
    const isOwner = String(fileContact.created_by) === String(userId);

    if (!canUpdateAll && !isOwner) {
      throw new AuthorizationError("You do not have permission to update this file contact");
    }

    // Handle company lookup if company_name is provided
    let updateData = { ...data };
    if (data.company_name && typeof data.company_name === "string") {
      const companyName = data.company_name.trim();
      if (companyName) {
        const company = await companyCrudModel.findByName(companyName);
        updateData.company_id = company?.id ?? null;
      }
      delete updateData.company_name;
    }

    // Normalize arrays
    if (updateData.email !== undefined) {
      updateData.email = Array.isArray(updateData.email) ? updateData.email : [];
    }
    if (updateData.phone_no !== undefined) {
      updateData.phone_no = Array.isArray(updateData.phone_no) ? updateData.phone_no : [];
    }

    // Detect changes
    const changes = fileContactModel.detectChanges(fileContact, updateData);

    if (!changes.hasChanges) {
      logger.info("No changes detected, returning existing file contact", {
        fileContactId,
      });
      return {
        contact: fileContact,
        changes,
        message: "No changes detected. File contact is already up to date.",
      };
    }

    // Update the file contact
    const updatedContact = await fileContactModel.update(
      fileContactId,
      updateData,
      userId,
    );

    if (!updatedContact) {
      throw new NotFoundError("File contact not found after update");
    }

    logger.info("File contact updated successfully", {
      fileContactId: updatedContact?.id,
      userId,
      changedFields: changes.changedFields,
    });

    // Send notification if status changed
    if (changes.changedFields.includes("status") && updatedContact.status) {
      try {
        const recipientUserIds: string[] = [];
        if (updatedContact.created_by && updatedContact.created_by !== currentUser.id) {
          recipientUserIds.push(String(updatedContact.created_by));
        }

        if (recipientUserIds.length > 0) {
          await notifyFollowUpStatusChanged({
            contactName: String(updatedContact.name || "A contact").trim() || "A contact",
            contactId: fileContactId,
            contactType: "file_contact",
            status: updatedContact.status,
            followUpId: fileContactId,
            recipientUserIds,
            sendNotificationsUsecase,
            actorUserId: currentUser.id,
            userModel,
            extraData: {
              importFileId: updatedContact.import_file_id ?? null,
            },
          });
        }

        // Notify the actor's manager about the file contact status change
        const formattedStatus = String(updatedContact.status)
          .replaceAll("_", " ")
          .replace(/\b\w/g, (c: string) => c.toUpperCase());
        await sendManagerNotification({
          actorUserId: currentUser.id,
          userModel,
          sendNotificationsUsecase,
          title: "File Contact Status Updated (Team)",
          body: `${String(updatedContact.name || "A contact").trim() || "A contact"}'s file contact status was updated to "${formattedStatus}" by {actorName}.`,
          data: {
            type: "follow_up_status_changed",
            contactId: fileContactId,
            contactType: "file_contact",
            contactName: String(updatedContact.name || "A contact").trim() || "A contact",
            importFileId: updatedContact.import_file_id ?? null,
            status: updatedContact.status,
          },
          existingRecipientIds: recipientUserIds,
          logger,
        });
      } catch (notifyError: any) {
        logger.error("Failed to send file contact status notification", {
          error: notifyError?.message,
          fileContactId,
        });
      }
    }

    return {
      contact: updatedContact,
      changes,
      message: `File contact updated successfully. ${changes.changedFields.length} field(s) changed: ${changes.changedFields.join(", ")}`,
    };
  };
};

export default updateFileContactUsecase;
