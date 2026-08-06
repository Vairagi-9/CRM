/**
 * File Contact Status Management
 * 
 * File contacts have restricted status progression compared to leads:
 * - Allowed statuses for file_contacts: "new", "tellicalling", "follow_up", "hold", "cancelled"
 * - Once a file_contact is converted to a lead, the lead can progress through all statuses
 * - The underlying file_contact status will only sync early stages plus hold/cancelled
 * - Later sales stages are tracked only on the lead
 * 
 * This design ensures:
 * 1. File contacts remain in early stages until properly qualified
 * 2. Advanced status tracking happens at the lead level
 * 3. Data integrity for imported contacts
 */

export const FILE_CONTACT_STATUS_VALUES = [
  "new",
  "tellicalling",
  "follow_up",
  "technical_offer",
  "commercial_offer",
  "negotiation",
  "converted",
  "hold",
  "cancelled",
] as const;

// File contacts can only be updated through early statuses, or closed as hold/cancelled.
// Later sales stages must happen after conversion to a lead.
export const FILE_CONTACT_ALLOWED_STATUS_VALUES = [
  "new",
  "tellicalling",
  "follow_up",
  "hold",
  "cancelled",
] as const;

export const isValidFileContactStatus = (value: unknown): value is string =>
  typeof value === "string" && FILE_CONTACT_STATUS_VALUES.includes(value as (typeof FILE_CONTACT_STATUS_VALUES)[number]);

export const isAllowedFileContactStatus = (value: unknown): value is string =>
  typeof value === "string" && FILE_CONTACT_ALLOWED_STATUS_VALUES.includes(value as (typeof FILE_CONTACT_ALLOWED_STATUS_VALUES)[number]);

export const canUpdateFileContactStatus = (currentStatus: string | null | undefined, newStatus: string): boolean => {
  // If current status is a lead-only stage, no further file-contact updates are allowed.
  if (currentStatus && !isAllowedFileContactStatus(currentStatus)) {
    return false;
  }
  
  // New status must be within the file-contact range.
  return isAllowedFileContactStatus(newStatus);
};
