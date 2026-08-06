import { getContactReadAccess } from "../../utils/contactAccess";
import { isMyContactType, normalizeContactType } from "../../utils/contactType";
import ensureMyContactCreatorFilterAccess from "./ensureMyContactCreatorFilterAccess";

const getContactSummaryUsecase = ({ contactModel, userModel, AuthorizationError }: any) => {
  return async (filters: Record<string, unknown>, currentUser: any) => {
    const contactType = normalizeContactType(filters.contact_type);
    const { canReadAll, canReadScoped } = getContactReadAccess(currentUser);

    if (!canReadAll && !canReadScoped) {
      throw new AuthorizationError("You do not have permission to view contacts.");
    }

    if (isMyContactType(contactType)) {
      await ensureMyContactCreatorFilterAccess({
        AuthorizationError,
        canReadAll,
        currentUser,
        requestedCreatorId: filters.created_by,
        userModel,
        unauthorizedMessage: "You can only view my contacts you are allowed to access.",
      });

      return contactModel.getSummary({
        ...filters,
        contact_type: contactType,
        created_by: canReadAll ? filters.created_by : undefined,
        visible_to_user_id: canReadAll ? undefined : currentUser.id,
      });
    }

    return contactModel.getSummary({
      ...filters,
      contact_type: contactType,
      assigned_to: filters.assigned_to,
    });
  };
};

export default getContactSummaryUsecase;
