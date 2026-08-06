import { Database } from "../../config/db";
import { normalizeContactType } from "../../utils/contactType";
import {
  getLeadAssignedUserIds,
  getLeadSelectedUserIds,
  notifyLeadCreated,
} from "./leadNotifications";
import { syncLeadAccessibilityWithAssignedUsers } from "./leadAccess";

const normalizeLeadSourceType = (value: unknown) => {
  if (typeof value !== "string" || !value.trim()) {
    return "file_contact";
  }

  const normalized = value.trim().toLowerCase();
  
  if (normalized === "file_contact") {
    return "file_contact";
  }
  
  if (normalized === "organization" || normalized === "contact") {
    return "organization";
  }
  
  if (normalized === "my_contact") {
    return "my_contact";
  }

  return normalizeContactType(value);
};

const buildLeadDescription = (contact: any) => {
  const payload = {
    name: contact.name ?? contact.contact_name ?? null,
    notes: contact.notes ?? contact.contact_notes ?? null,
    company_id: contact.company_id ?? null,
    company_name: contact.company_name ?? null,
    email: Array.isArray(contact.email) ? contact.email : Array.isArray(contact.emails) ? contact.emails : [],
    phone_no: Array.isArray(contact.phone_no)
      ? contact.phone_no
      : Array.isArray(contact.phone_numbers)
        ? contact.phone_numbers
        : [],
    designation: contact.designation ?? null,
    city: contact.city ?? contact.address?.city ?? null,
    state: contact.state ?? contact.address?.state ?? null,
    pin: contact.pin ?? contact.pin_code ?? contact.address?.pin_code ?? null,
    metadata: contact.metadata ?? {},
  };

  return JSON.stringify(payload);
};

const transferFileContactsToLeadUsecase = ({
  fileContactModel,
  contactModel,
  leadModel,
  userModel,
  sendNotificationsUsecase,
  AuthorizationError,
  ValidationError,
  logger,
}: any) => {
  return async (
    contactIds: string[],
    contactTypeInput: unknown,
    currentUser: any,
    options?: {
      accessibility?: string[];
      assigned_users?: string[];
    },
  ) => {
    const userId = currentUser?.id;
    const permissions = currentUser?.permissions || [];

    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    const canCreate =
      permissions.includes("*") ||
      permissions.includes("lead:create") ||
      permissions.includes("lead:manage");

    if (!canCreate) {
      throw new AuthorizationError("You do not have permission to create leads");
    }

    if (!contactIds.length) {
      throw new ValidationError("Please select at least one contact to transfer.");
    }

    const sourceContactType = normalizeLeadSourceType(contactTypeInput);
    
    // Fetch source contacts based on type
    let sourceContacts;
    if (sourceContactType === "file_contact") {
      sourceContacts = await fileContactModel.findByIds(contactIds);
    } else if (sourceContactType === "organization" || sourceContactType === "my_contact") {
      sourceContacts = await Promise.all(
        contactIds.map((contactId) => contactModel.findById(contactId, sourceContactType)),
      ).then((contacts) => contacts.filter(Boolean));
    } else {
      throw new ValidationError(`Invalid contact type: ${sourceContactType}`);
    }

    if (sourceContacts.length !== contactIds.length) {
      throw new ValidationError("Some selected contacts were not found.");
    }

    // Note: We allow the same contact to be transferred to leads multiple times
    // Each transfer creates a new lead with a unique ID
    // This is intentional to support multiple lead workflows for the same contact
    
    const rawAccessibility = Array.isArray(options?.accessibility) && options.accessibility.length
      ? options.accessibility
      : ["me"];
    const assignedUsers = Array.isArray(options?.assigned_users) ? options.assigned_users : [];
    const accessibility = syncLeadAccessibilityWithAssignedUsers({
      accessibility: rawAccessibility,
      assignedUsers,
    });

    if (accessibility.includes("selected") && getLeadSelectedUserIds(accessibility).length === 0) {
      throw new ValidationError(
        "When accessibility includes 'selected', at least one user ID must be provided in the accessibility array",
      );
    }

    const userIdsToValidate = [
      ...getLeadSelectedUserIds(accessibility),
      ...getLeadAssignedUserIds(assignedUsers),
    ];

    if (userIdsToValidate.length) {
      const users = await Promise.all(
        [...new Set(userIdsToValidate)].map((userId) => userModel.getUserById(userId)),
      );

      if (users.some((user) => !user)) {
        throw new ValidationError("Some selected or assigned users do not exist");
      }
    }

    const transaction = await Database.beginTransaction();
    let createdLeads: any[] = [];
    let committed = false;

    try {
      const created = await leadModel.createMany(
        sourceContacts.map((contact: any) => ({
          contact_id: contact.id,
          contact_type: sourceContactType,
          status: String(contact.current_status ?? contact.status ?? "new"),
          description: null,
          accessibility,
          assigned_users: assignedUsers,
          created_by: userId,
          updated_by: userId,
        })),
        transaction,
      );

      await Database.commitTransaction(transaction);
      committed = true;

      try {
        createdLeads = await Promise.all(
          created.map((lead: any) => leadModel.findById(lead.id)),
        );
      } catch (notificationLookupError: any) {
        logger?.warn?.("Leads created but notification lookup failed", {
          error: notificationLookupError?.message,
          leadIds: created.map((lead: any) => lead?.id).filter(Boolean),
        });
      }

      return {
        requested_count: contactIds.length,
        transferred_count: created.length,
        skipped_count: 0,
      };
    } catch (error) {
      if (!committed) {
        await Database.rollbackTransaction(transaction);
      }
      throw error;
    } finally {
      if (createdLeads.length) {
        try {
          await Promise.all(
            createdLeads
              .filter(Boolean)
              .map((lead: any) =>
                notifyLeadCreated({
                  lead,
                  accessibility,
                  assignedUsers,
                  userModel,
                  sendNotificationsUsecase,
                  actorUserId: userId,
                }),
              ),
          );
        } catch (notificationError: any) {
          logger?.warn?.("Leads created but notification dispatch failed", {
            error: notificationError?.message,
            leadIds: createdLeads.map((lead: any) => lead?.id).filter(Boolean),
          });
        }
      }
    }
  };
};

export default transferFileContactsToLeadUsecase;
