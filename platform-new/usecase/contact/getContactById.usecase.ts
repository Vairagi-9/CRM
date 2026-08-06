import { canReadScopedContact, getContactReadAccess } from "../../utils/contactAccess";
import { resolveContactById } from "../../utils/contactLookup";
import { isMyContactType } from "../../utils/contactType";

const isSuperAdmin = (currentUser: any) =>
  currentUser?.role === "super_admin";

const getContactByIdUsecase = ({ contactModel, userModel, NotFoundError, AuthorizationError }: any) => {
  return async (id: string, currentUser: any, contactTypeInput?: unknown) => {
    const { contact, contactType } = await resolveContactById(
      contactModel,
      id,
      contactTypeInput,
    );
    if (!contact) {
      throw new NotFoundError("Contact");
    }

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
        throw new AuthorizationError("You do not have permission to view this contact.");
      }
    }

    return contact;
  };
};

export default getContactByIdUsecase;
