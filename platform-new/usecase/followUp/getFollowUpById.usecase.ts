import {
  canReadScopedContact,
  getContactReadAccess,
} from "../../utils/contactAccess";
import { isFileContactType, isLeadContactType, isMyContactType } from "../../utils/contactType";

const getFollowUpByIdUsecase = ({
  followUpModel,
  contactModel,
  fileContactModel,
  leadModel,
  userModel,
  NotFoundError,
  AuthorizationError,
}: any) => {
  return async (id: string, currentUser: { id: string; role?: string; permissions?: string[] }) => {
    const followUp = await followUpModel.findById(id);
    if (!followUp) {
      throw new NotFoundError("Follow up");
    }

    const contact = isLeadContactType(followUp.contact_type)
      ? await leadModel.findById(followUp.contact_id)
      : isFileContactType(followUp.contact_type)
        ? await fileContactModel.findById(followUp.contact_id)
        : await contactModel.findById(
            followUp.contact_id,
            followUp.contact_type,
          );
    if (!contact) {
      throw new NotFoundError("Contact");
    }

    if (isLeadContactType(followUp.contact_type) || isFileContactType(followUp.contact_type)) {
      const permissions = currentUser?.permissions || [];
      
      if (isLeadContactType(followUp.contact_type)) {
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
            throw new AuthorizationError("You do not have permission to view this follow up.");
          }
        }
      } else {
        const canReadFileContact =
          permissions.includes("*") ||
          permissions.includes("file-contact:read:all") ||
          permissions.includes("file-contact:manage");

        if (!canReadFileContact && contact.created_by !== currentUser.id) {
          throw new AuthorizationError("You do not have permission to view this follow up.");
        }
      }
    } else {
      const { canReadAll, canReadScoped } = getContactReadAccess(currentUser);
      if (!canReadAll) {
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
          throw new AuthorizationError("You do not have permission to view this follow up.");
        }
      }
    }

    return followUp;
  };
};

export default getFollowUpByIdUsecase;
