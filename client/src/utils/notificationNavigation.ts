type NotificationData = Record<string, unknown> | null | undefined;

const asTrimmedString = (value: unknown): string => {
  return typeof value === "string" ? value.trim() : "";
};

const buildPathWithQuery = (pathname: string, query: Record<string, string>) => {
  const searchParams = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value) {
      searchParams.set(key, value);
    }
  });

  const search = searchParams.toString();
  return search ? `${pathname}?${search}` : pathname;
};

export const resolveNotificationTarget = (data: NotificationData) => {
  const type = asTrimmedString(data?.type).toLowerCase();
  const activityId =
    asTrimmedString(data?.activityId) ||
    (asTrimmedString(data?.entityName).toLowerCase() === "activity"
      ? asTrimmedString(data?.entityId)
      : "");
  const taskId =
    asTrimmedString(data?.taskId) ||
    (asTrimmedString(data?.entityName).toLowerCase() === "task" ||
    asTrimmedString(data?.type).toLowerCase() === "task_comment"
      ? asTrimmedString(data?.entityId)
      : "");
  const leadId = asTrimmedString(data?.leadId) || asTrimmedString(data?.lead_id);
  const importFileId = asTrimmedString(data?.importFileId) || asTrimmedString(data?.import_file_id);
  const ticketId = asTrimmedString(data?.ticketId) || (asTrimmedString(data?.entityName).toLowerCase() === "ticket" ? asTrimmedString(data?.entityId) : "");
  const projectId = asTrimmedString(data?.projectId);
  const contactId = asTrimmedString(data?.contactId) || asTrimmedString(data?.contact_id) || (asTrimmedString(data?.entityName).toLowerCase() === "contact" ? asTrimmedString(data?.entityId) : "");
  const contactType = asTrimmedString(data?.contactType) || asTrimmedString(data?.contact_type);
  const announcementId = asTrimmedString(data?.announcementId) || (asTrimmedString(data?.entityName).toLowerCase() === "announcement" ? asTrimmedString(data?.entityId) : "");
  const invoiceId = asTrimmedString(data?.invoiceId);
  const commentId = asTrimmedString(data?.commentId);
  const entityName = asTrimmedString(data?.entityName).toLowerCase();
  const reportTargetId = asTrimmedString(data?.reportTargetId);

  // Tasks — direct to task detail
  if (taskId) {
    return buildPathWithQuery(`/tasks/${encodeURIComponent(taskId)}`, { commentId });
  }

  // Activity with project — direct to activity detail
  if (activityId && projectId) {
    return buildPathWithQuery(
      `/projects/${encodeURIComponent(projectId)}/activity/${encodeURIComponent(activityId)}`,
      { commentId },
    );
  }

  // Tickets — direct to ticket detail
  if (ticketId) {
    return buildPathWithQuery(`/tickets/${encodeURIComponent(ticketId)}`, { commentId });
  }

  // Leads — direct to lead detail or leads list
  if (leadId) {
    return `/leads/${encodeURIComponent(leadId)}`;
  }

  if (contactType === "lead") {
    return contactId ? `/leads/${encodeURIComponent(contactId)}` : "/leads";
  }

  if (contactType === "file_contact") {
    if (contactId && importFileId) {
      return `/sales-imports/${encodeURIComponent(importFileId)}/contacts/${encodeURIComponent(contactId)}`;
    }
    return importFileId ? `/sales-imports/${encodeURIComponent(importFileId)}` : "/sales-imports";
  }

  // Follow-up reminders — go to contact or lead detail based on contactType
  if (type === "next_follow_up_due_soon" || type === "closing_date_due_soon") {
    if (contactId) {
      if (contactType === "lead") {
        return `/leads/${encodeURIComponent(contactId)}`;
      }
      return buildPathWithQuery(`/contacts/${encodeURIComponent(contactId)}`, {
        contact_type: contactType,
      });
    }
    return "/follow-ups";
  }

  // Follow-up status changed — go to contact or lead detail
  if (type === "follow_up_status_changed") {
    if (contactId) {
      if (contactType === "lead") {
        return `/leads/${encodeURIComponent(contactId)}`;
      }
      if (contactType === "file_contact") {
        return "/sales-imports";
      }
      return buildPathWithQuery(`/contacts/${encodeURIComponent(contactId)}`, {
        contact_type: contactType,
      });
    }
    return "/follow-ups";
  }

  // Contacts — direct to contact detail
  if (contactId) {
    return buildPathWithQuery(`/contacts/${encodeURIComponent(contactId)}`, {
      contact_type: contactType,
      commentId,
    });
  }

  // Announcements — direct to announcements with query
  if (announcementId) {
    return buildPathWithQuery("/announcements", { announcementId, commentId });
  }

  // Invoices — direct to invoice PDF
  if (invoiceId) {
    return `/invoices/${encodeURIComponent(invoiceId)}/pdf`;
  }

  // Projects — direct to project detail
  if (projectId) {
    return buildPathWithQuery(`/projects/${encodeURIComponent(projectId)}`, { commentId });
  }

  // Sales target assignment
  if (reportTargetId) {
    return "/reports";
  }

  // Type-based fallbacks
  if (type === "activity_created" || type === "activity_comment") {
    return "/projects";
  }

  if (type === "ticket_created" || type === "ticket_updated" || type === "ticket_reassigned" || type === "ticket_comment" || entityName === "ticket") {
    return "/tickets";
  }

  if (type === "announcement_created" || type === "announcement_updated" || type === "announcement_comment" || entityName === "announcement") {
    return "/announcements";
  }

  if (type === "contact_shared" || type === "contact_updated" || entityName === "contact") {
    return buildPathWithQuery("/contacts", { contact_type: contactType });
  }

  if (type === "lead_created" || type === "lead_assigned") {
    return "/leads";
  }

  if (type === "project_created" || type === "project_assigned" || type === "project_stage_changed" || type === "comment") {
    return "/projects";
  }

  if (type === "invoice_created" || type === "invoice_updated") {
    return "/invoices";
  }

  if (type.startsWith("task_")) {
    return "/tasks";
  }

  if (type.startsWith("activity_")) {
    return "/projects";
  }

  if (type.startsWith("ticket_")) {
    return "/tickets";
  }

  if (type.startsWith("announcement_")) {
    return "/announcements";
  }

  if (type.startsWith("contact_") || type.startsWith("follow_up")) {
    return buildPathWithQuery("/contacts", { contact_type: contactType });
  }

  if (type.startsWith("lead_")) {
    return "/leads";
  }

  if (importFileId || type.startsWith("import_file") || type.startsWith("file_contact")) {
    return importFileId ? `/sales-imports/${encodeURIComponent(importFileId)}` : "/sales-imports";
  }

  if (type.startsWith("project_") || type === "comment") {
    return "/projects";
  }

  if (type.startsWith("invoice_")) {
    return "/invoices";
  }

  return "/notifications";
};
