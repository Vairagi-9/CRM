/**
 * Shared lead serialization helpers used by both listLeads and getLeadById controllers.
 * Centralised here so the API response shape stays consistent across all lead endpoints.
 */

export const sanitizeLeadMetadata = (metadata: unknown) => {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return {};
  }

  const { __metadata_field_order, ...filteredMetadata } = metadata as Record<string, unknown>;
  return filteredMetadata;
};

export const isLeadActuallyUpdated = (lead: any) => {
  if (!lead.created_at || !lead.updated_at) return false;
  return new Date(lead.updated_at).getTime() !== new Date(lead.created_at).getTime();
};

export const toLeadResponse = (lead: any) => {
  const wasUpdated = isLeadActuallyUpdated(lead);
  
  return {
    id: lead.id,
    contact_id: lead.contact_id,
    contact_type: lead.contact_type,
    priority: lead.priority ?? "medium",
    status: lead.status,
    description: lead.description ?? null,
    accessibility: Array.isArray(lead.accessibility) ? lead.accessibility : [],
    assigned_users: Array.isArray(lead.assigned_users) ? lead.assigned_users : [],
    created_at: lead.created_at,
    created_by: lead.created_by,
    created_by_name: lead.created_by_name ?? null,
    ...(wasUpdated && {
      updated_at: lead.updated_at,
      updated_by: lead.updated_by,
      updated_by_name: lead.updated_by_name ?? null,
    }),
    import_file_id: lead.import_file_id ?? null,
    
    // Contact information
    name: lead.contact_name ?? lead.name ?? null,
    contact_name: lead.contact_name ?? lead.name ?? null,
    notes: lead.notes ?? null,
    company_id: lead.company_id ?? null,
    company_name: lead.company_name ?? null,
    email: Array.isArray(lead.email) ? lead.email : [],
    phone_no: Array.isArray(lead.phone_no) ? lead.phone_no : [],
    designation: lead.designation ?? null,
    city: lead.city ?? null,
    state: lead.state ?? null,
    pin: lead.pin ?? null,
    metadata: sanitizeLeadMetadata(lead.metadata ?? {}),
  };
};
