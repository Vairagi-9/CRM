import { getContactReadAccess } from "../../utils/contactAccess";
import { isMyContactType, normalizeContactType } from "../../utils/contactType";
import ensureMyContactCreatorFilterAccess from "./ensureMyContactCreatorFilterAccess";

const listContactsUsecase = ({
  contactModel,
  userModel,
  AuthorizationError,
  getPaginationMeta,
  logger,
}: any) => {
  return async (filters: any, currentUser: any) => {
    const contactType = normalizeContactType(filters.contact_type);
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const sortBy = filters.sortBy ?? "created_at";
    const sortOrder: "asc" | "desc" = filters.sortOrder ?? "desc";
    const { canReadAll, canReadScoped } = getContactReadAccess(currentUser);

    if (!canReadAll && !canReadScoped) {
      throw new AuthorizationError("You do not have permission to view contacts.");
    }

    const normalizedFilters: any = {
      ...filters,
      contact_type: contactType,
      page,
      limit,
      sortBy,
      sortOrder,
    };

    if (isMyContactType(contactType)) {
      await ensureMyContactCreatorFilterAccess({
        AuthorizationError,
        canReadAll,
        currentUser,
        requestedCreatorId: filters.created_by,
        userModel,
        unauthorizedMessage: "You can only view my contacts you are allowed to access.",
      });

      if (canReadAll) {
        normalizedFilters.created_by = filters.created_by;
      } else {
        normalizedFilters.visible_to_user_id = currentUser.id;
      }
    } else {
      normalizedFilters.assigned_to = filters.assigned_to;
    }

    const { contacts, total } = await contactModel.findAll(normalizedFilters);
    const pagination = getPaginationMeta(total, {
      page,
      limit,
      sortBy,
      sortOrder,
    });

    logger.info("Contacts fetched", { total, page, limit, contactType });
    return { contacts , pagination };
  };
};

export default listContactsUsecase;
