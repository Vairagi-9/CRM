const toContactDetailResponse = (contact: any) => ({
  id: contact.id,
  contact_type: contact.contact_type,
  name: contact.name ?? contact.contact_name ?? null,
  notes: contact.notes ?? contact.contact_notes ?? null,
  company_id: contact.company_id ?? null,
  company_name: contact.company_name ?? null,
  type: contact.type ?? null,
  source: contact.source ?? null,
  
  // Assignment information
  assigned_to: contact.assigned_to ?? null,
  assigned_to_name: contact.assigned_to_name ?? null,
  assigned_by: contact.assigned_by ?? null,
  assigned_by_name: contact.assigned_by_name ?? null,
  assigned_at: contact.assigned_at ?? null,
  
  // Contact details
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
  designation: contact.designation ?? null,
  
  // Address information
  address: contact.address ?? null,
  city: contact.address?.city ?? contact.city ?? null,
  state: contact.address?.state ?? contact.state ?? null,
  pin_code: contact.address?.pin_code ?? contact.pin_code ?? null,
  
  // Metadata - all unmatched/custom fields
  metadata: contact.metadata ?? {},
  
  // Status and accessibility
  status: contact.status ?? contact.current_status ?? null,
  accessibility: Array.isArray(contact.accessibility) ? contact.accessibility : [],
  
  // Audit information
  created_at: contact.created_at,
  created_by: contact.created_by ?? null,
  created_by_name: contact.created_by_name ?? null,
  created_by_email: contact.created_by_email ?? null,
  updated_at: contact.updated_at ?? null,
  updated_by: contact.updated_by ?? null,
  updated_by_name: contact.updated_by_name ?? null,
});

const getContactByIdController = ({ getContactByIdUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;
    const requestedContactType = req.query.contact_type ?? req.query.flag ?? null;
    logger.info("GET /contacts/:id - get contact request", {
      contactId: req.params.id,
      requestedContactType,
      requestId: res.locals.requestId,
    });

    const contact = await getContactByIdUsecase(
      req.params.id,
      currentUser,
      requestedContactType ?? undefined,
    );
    const serializedContact = toContactDetailResponse(contact);

    logger.info("GET /contacts/:id - contact returned", {
      contactId: req.params.id,
      contactType: contact.contact_type,
      requestId: res.locals.requestId,
    });
    return ApiResponseHandler.success(res, serializedContact, "Contact fetched successfully");
  });
};

export default getContactByIdController;
