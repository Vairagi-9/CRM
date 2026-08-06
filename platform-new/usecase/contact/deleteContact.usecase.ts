import { resolveContactById } from "../../utils/contactLookup";
import {
  getContactDeleteAccess,
  canDeleteOrganizationContact,
  canAccessScopedContact,
} from "../../utils/contactAccess";
import { isMyContactType, normalizeContactType } from "../../utils/contactType";

export interface CurrentUser {
  id: string;
  role?: string;
  permissions?: string[];
}

const deleteContactUsecase = ({
  contactModel,
  AuthorizationError,
  logger,
}: any) => {
  return async (ids: string[], contactTypeInput: string | undefined, currentUser: CurrentUser) => {
    if (!ids || ids.length === 0) {
      throw new Error("At least one contact ID is required");
    }

    // Pre-check: if a contact_type is explicitly provided, validate permission upfront
    // to fail fast before touching the DB.
    if (contactTypeInput) {
      const resolvedType = normalizeContactType(contactTypeInput);
      if (isMyContactType(resolvedType)) {
        const { canDelete } = getContactDeleteAccess(currentUser);
        if (!canDelete) {
          throw new AuthorizationError("You do not have permission to delete contacts.");
        }
      } else {
        // organization table — explicit permission required, no role bypass
        if (!canDeleteOrganizationContact(currentUser)) {
          throw new AuthorizationError(
            "You do not have permission to delete organization contacts.",
          );
        }
      }
    }

    const results: { deleted: string[]; failed: Array<{ id: string; reason: string }> } = {
      deleted: [],
      failed: [],
    };

    for (const id of ids) {
      try {
        const { contact, contactType: resolvedType } = await resolveContactById(
          contactModel,
          id,
          contactTypeInput,
        );

        if (!contact) {
          results.failed.push({ id, reason: "Contact not found" });
          continue;
        }

        if (isMyContactType(resolvedType)) {
          // my_contacts: role-aware permission check
          const { canDelete } = getContactDeleteAccess(currentUser);
          if (!canDelete) {
            results.failed.push({ id, reason: "Access denied" });
            continue;
          }

          // Scoped users can only delete contacts they own or have accessibility to
          const isAdminLike =
            currentUser.role === "super_admin" ||
            currentUser.permissions?.includes("*") ||
            currentUser.permissions?.includes("contact:manage");

          if (!isAdminLike && !canAccessScopedContact(resolvedType, contact, currentUser)) {
            results.failed.push({ id, reason: "Access denied" });
            continue;
          }
        } else {
          // organization contacts (contacts table): explicit permission only, no role bypass
          if (!canDeleteOrganizationContact(currentUser)) {
            results.failed.push({ id, reason: "Access denied" });
            continue;
          }
        }

        const deleted = await contactModel.delete(id, resolvedType);
        if (deleted) {
          results.deleted.push(id);
        } else {
          results.failed.push({ id, reason: "Delete failed" });
        }
      } catch (error: any) {
        logger.error("Failed to delete contact", { id, error: error?.message });
        results.failed.push({ id, reason: error?.message ?? "Unknown error" });
      }
    }

    logger.info("Bulk delete contacts completed", {
      userId: currentUser.id,
      requested: ids.length,
      deleted: results.deleted.length,
      failed: results.failed.length,
    });

    return {
      data: {
        deleted: results.deleted.length,
        failed: results.failed,
      },
      message:
        results.failed.length === 0
          ? `${results.deleted.length} contact${results.deleted.length === 1 ? "" : "s"} deleted successfully`
          : `${results.deleted.length} deleted, ${results.failed.length} failed`,
    };
  };
};

export default deleteContactUsecase;
