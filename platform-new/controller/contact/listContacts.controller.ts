import {
  ORGANIZATION_CONTACT_TYPE,
  resolveContactTypeInputWithFallback,
} from "../../utils/contactType";

const toListContactResponse = (contact: any) => ({
  id: contact.id,
  contact_id: contact.contact_id ?? contact.id,
  contact_type: contact.contact_type,
  name: contact.name ?? contact.contact_name ?? contact.first_name ?? null,
  notes: contact.notes ?? contact.contact_notes ?? contact.description ?? null,
  company_id: contact.company_id ?? null,
  company_name: contact.company_name,
  emails: Array.isArray(contact.emails)
    ? contact.emails
    : Array.isArray(contact.contact_emails)
      ? contact.contact_emails
      : [],
  phone_numbers: Array.isArray(contact.phone_numbers)
    ? contact.phone_numbers
    : Array.isArray(contact.contact_phone_numbers)
      ? contact.contact_phone_numbers
      : [],
  designation: contact.designation,
  type: contact.type ?? null,
  source: contact.source ?? null,
  address: contact.address,
  assigned_to: contact.assigned_to ?? null,
  assigned_to_name: contact.assigned_to_name ?? null,
  assigned_by: contact.assigned_by ?? null,
  assigned_by_name: contact.assigned_by_name ?? null,
  assigned_at: contact.assigned_at ?? null,
  created_by_name: contact.created_by_name ?? null,
  created_by: contact.created_by ?? null,
  updated_at: contact.updated_at,
  created_at: contact.created_at,
  updated_by_name: contact.updated_by_name ?? null,
  updated_by: contact.updated_by ?? null,
  metadata: contact.metadata,
  status: contact.status ?? contact.current_status ?? null,
  accessibility: contact.accessibility ?? [],
});

const listContactsController = ({ listContactsUsecase, ApiResponseHandler, getPaginationParams, asyncHandler, logger }: any) => {
  const getFirstValue = (value: unknown): string | undefined => {
    if (Array.isArray(value)) {
      const first = value.find((entry) => entry !== undefined && entry !== null && String(entry).trim());
      return first === undefined || first === null ? undefined : String(first);
    }

    if (value === undefined || value === null) {
      return undefined;
    }

    const normalized = String(value).trim();
    return normalized ? normalized : undefined;
  };

  const pickQueryValue = (query: any, keys: string[]): string | undefined => {
    for (const key of keys) {
      const value = getFirstValue(query[key]);
      if (value !== undefined) {
        return value;
      }
    }

    return undefined;
  };

  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;
    const paginationParams = getPaginationParams(req.query);
    const contactType = resolveContactTypeInputWithFallback(
      req.query,
      ORGANIZATION_CONTACT_TYPE,
    );
    const search = pickQueryValue(req.query, ["search", "serach"]);
 
    const filters = {
      contact_type: contactType,
      search,
      status: pickQueryValue(req.query, ["status"]),
      company_id: pickQueryValue(req.query, ["company_id"]),
      company_name: pickQueryValue(req.query, ["company_name"]),
      created_by_name: pickQueryValue(req.query, ["created_by_name"]),
      updated_by_name: pickQueryValue(req.query, ["updated_by_name"]),
      assigned_to: pickQueryValue(req.query, ["assigned_to"]),
      designation: pickQueryValue(req.query, ["designation"]),
      city: pickQueryValue(req.query, ["city"]),
      state: pickQueryValue(req.query, ["state"]),
      created_by: pickQueryValue(req.query, ["created_by"]),
      updated_by: pickQueryValue(req.query, ["updated_by"]),
      type: pickQueryValue(req.query, ["type"]),
      source: pickQueryValue(req.query, ["source"]),
      start_date: pickQueryValue(req.query, ["start_date"]) ? new Date(pickQueryValue(req.query, ["start_date"]) as string) : undefined,
      end_date: pickQueryValue(req.query, ["end_date"]) ? new Date(pickQueryValue(req.query, ["end_date"]) as string) : undefined,
      updated_at: pickQueryValue(req.query, ["updated_at"]) ? new Date(pickQueryValue(req.query, ["updated_at"]) as string) : undefined,
      page: paginationParams.page,
      limit: paginationParams.limit,
      sortBy:
        paginationParams.sortBy === "createdAt"
          ? "created_at"
          : paginationParams.sortBy,
      sortOrder: paginationParams.sortOrder,
    };
 
    logger.info("GET /contacts - list contacts request", {
      query: req.query,
      contactType,
      requestId: res.locals.requestId,
    });
 
    const { contacts, pagination } = await listContactsUsecase(filters, currentUser);
    const serializedContacts = contacts.map(toListContactResponse);
 
    logger.info("GET /contacts - contacts returned", {
      count: serializedContacts.length,
      contactType,
      requestId: res.locals.requestId,
    });
    return ApiResponseHandler.success(res, serializedContacts, "Contacts fetched successfully", { pagination });
  });
};
 
export default listContactsController;
 
 
