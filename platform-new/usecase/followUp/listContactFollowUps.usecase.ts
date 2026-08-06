import type { FollowUpFilters } from "../../types/followUp.types";
import {
  canReadScopedContact,
  getContactReadAccess,
} from "../../utils/contactAccess";
import { resolveFollowUpContactById } from "../../utils/contactLookup";
import {
  isFileContactType,
  isLeadContactType,
  isMyContactType,
  parseFollowUpContactType,
} from "../../utils/contactType";

const listContactFollowUpsUsecase = ({
  followUpModel,
  contactModel,
  fileContactModel,
  leadModel,
  userModel,
  NotFoundError,
  AuthorizationError,
  getPaginationMeta,
}: any) => {
  return async (filters: FollowUpFilters, currentUser: { id: string; role?: string; permissions?: string[] }) => {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const requestedContactType = filters.contact_type
      ? parseFollowUpContactType(filters.contact_type)
      : undefined;
    const isLeadTarget = requestedContactType ? isLeadContactType(requestedContactType) : false;

    const { contact, contactType } = isLeadTarget
      ? {
          contact: await leadModel.findById(filters.contact_id),
          contactType: "lead" as const,
        }
      : await resolveFollowUpContactById(
          contactModel,
          fileContactModel,
          filters.contact_id,
          filters.contact_type,
        );
    if (!contact) {
      throw new NotFoundError("Contact");
    }

    if (isLeadContactType(contactType)) {
      const permissions = currentUser?.permissions || [];
      const canReadLead =
        permissions.includes("*") ||
        permissions.includes("lead:read:all") ||
        permissions.includes("lead:manage");

      if (!canReadLead) {
        const accessibility = Array.isArray(contact.accessibility) ? contact.accessibility : [];
        const hasAccess =
          accessibility.includes("all") ||
          contact.created_by === currentUser.id ||
          (accessibility.includes("selected") && accessibility.includes(currentUser.id));

        if (!hasAccess) {
          throw new AuthorizationError("You do not have permission to view follow ups for this contact.");
        }
      }
    } else if (isFileContactType(contactType)) {
      const permissions = currentUser?.permissions || [];
      const canReadFileContact =
        permissions.includes("*") ||
        permissions.includes("file-contact:read:all") ||
        permissions.includes("file-contact:manage");

      if (!canReadFileContact && contact.created_by !== currentUser.id) {
        throw new AuthorizationError("You do not have permission to view follow ups for this contact.");
      }
    } else {
      const { canReadAll, canReadScoped } = getContactReadAccess(currentUser);
      if (!canReadAll) {
        let canRead = canReadScoped && canReadScopedContact(contactType, contact, currentUser);

        if (
          !canRead &&
          canReadScoped &&
          isMyContactType(contactType) &&
          contact.created_by
        ) {
          canRead = await userModel.isUserInManagerChain(
            contact.created_by,
            currentUser.id,
          );
        }

        if (!canRead) {
          throw new AuthorizationError("You do not have permission to view follow ups for this contact.");
        }
      }
    }

    const { followUps, total } = await followUpModel.listByContact(
      filters.contact_id,
      contactType,
      { page, limit },
    );

    return {
      followUps,
      pagination: getPaginationMeta(total, {
        page,
        limit,
        sortBy: "created_at",
        sortOrder: "desc",
      }),
    };
  };
};

export default listContactFollowUpsUsecase;
