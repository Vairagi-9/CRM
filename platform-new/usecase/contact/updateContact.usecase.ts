import type {
  ContactAddress,
  ContactMetadata,
  UpdateContactInput,
} from "../../types/contact.types";
import {
  canAccessScopedContact,
  getContactUpdateAccess,
} from "../../utils/contactAccess";
import { resolveContactById } from "../../utils/contactLookup";
import { isMyContactType, normalizeContactType } from "../../utils/contactType";

const areStringArraysEqual = (left?: string[], right?: string[]) => {
  if (left === undefined || right === undefined) return left === right;
  if (left.length !== right.length) return false;

  return left.every((value, index) => value === right[index]);
};

type ComparableAddress = {
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
};

const areMetadataEqual = (
  left?: ContactMetadata | null,
  right?: ContactMetadata | null,
) => JSON.stringify(left ?? null) === JSON.stringify(right ?? null);

const areAddressesEqual = (
  left?: ComparableAddress | null,
  right?: ComparableAddress | null,
) => (
  (left?.city ?? null) === (right?.city ?? null) &&
  (left?.state ?? null) === (right?.state ?? null) &&
  (left?.pin_code ?? null) === (right?.pin_code ?? null)
);

const normalizeAddressUpdate = (data: UpdateContactInput) => {
  if (data.address === undefined) {
    return undefined;
  }

  return {
    city:
      data.address.city !== undefined
        ? data.address.city?.trim() || null
        : undefined,
    state:
      data.address.state !== undefined
        ? data.address.state?.trim() || null
        : undefined,
    pin_code:
      data.address.pin_code !== undefined
        ? data.address.pin_code?.trim() || null
        : undefined,
  };
};

const buildUpdatedFieldNames = (
  changedPayload: Record<string, unknown> & {
    address?: Record<string, string | null | undefined>;
  },
  options: { linkedCompanyNameUpdated?: boolean } = {},
) => {
  const fieldNames: string[] = [];

  if (changedPayload.name !== undefined) fieldNames.push("name");
  if (changedPayload.notes !== undefined) fieldNames.push("notes");
  if (
    changedPayload.company_name !== undefined ||
    options.linkedCompanyNameUpdated
  ) {
    fieldNames.push("company_name");
  }
  if (changedPayload.designation !== undefined) fieldNames.push("designation");
  if (changedPayload.source !== undefined) fieldNames.push("source");
  if (changedPayload.metadata !== undefined) fieldNames.push("metadata");
  if (changedPayload.accessibility !== undefined) fieldNames.push("accessibility");
  if (changedPayload.emails !== undefined) fieldNames.push("emails");
  if (changedPayload.phone_numbers !== undefined) fieldNames.push("phone_numbers");
  if (changedPayload.status !== undefined) fieldNames.push("status");

  if (changedPayload.address) {
    if (changedPayload.address.city !== undefined) {
      fieldNames.push("address.city");
    }
    if (changedPayload.address.state !== undefined) {
      fieldNames.push("address.state");
    }
    if (changedPayload.address.pin_code !== undefined) {
      fieldNames.push("address.pin_code");
    }
  }

  return fieldNames;
};

const buildUpdatedFieldsResponse = (
  id: string,
  contact: ExistingContact & { updated_at?: Date | null },
  changedPayload: Record<string, unknown> & {
    address?: Record<string, string | null | undefined>;
  },
  options: { linkedCompanyNameUpdated?: boolean } = {},
) => {
  const response: Record<string, unknown> = {
    id,
    contact_type: contact.contact_type,
    updated_at: contact.updated_at ?? null,
  };

  if (changedPayload.name !== undefined) {
    response.name = contact.name;
  }

  if (changedPayload.notes !== undefined) {
    response.notes = contact.notes ?? null;
  }
  if (
    changedPayload.company_name !== undefined ||
    options.linkedCompanyNameUpdated
  ) {
    response.company_name = contact.company_name ?? null;
  }
  if (changedPayload.designation !== undefined) {
    response.designation = contact.designation ?? null;
  }
  if (changedPayload.source !== undefined) {
    response.source = contact.source ?? null;
  }
  if (changedPayload.metadata !== undefined) response.metadata = contact.metadata ?? null;
  if (changedPayload.accessibility !== undefined) {
    response.accessibility = contact.accessibility ?? [];
  }
  if (changedPayload.emails !== undefined) response.emails = contact.emails ?? [];
  if (changedPayload.phone_numbers !== undefined) {
    response.phone_numbers = contact.phone_numbers ?? [];
  }

  if (changedPayload.address) {
    const updatedAddress = contact.address ?? null;
    const addressResponse: Record<string, string | null> = {};

    if (changedPayload.address.city !== undefined) {
      addressResponse.city = updatedAddress?.city ?? null;
    }
    if (changedPayload.address.state !== undefined) {
      addressResponse.state = updatedAddress?.state ?? null;
    }
    if (changedPayload.address.pin_code !== undefined) {
      addressResponse.pin_code = updatedAddress?.pin_code ?? null;
    }

    response.address = addressResponse;
  }

  return response;
};

const buildUpdateMessage = (updatedFieldNames: string[]) => {
  if (updatedFieldNames.length === 1) {
    return `Contact updated successfully. Updated field: ${updatedFieldNames[0]}.`;
  }

  return `Contact updated successfully. Updated fields: ${updatedFieldNames.join(", ")}.`;
};

interface ExistingContact {
  id: string;
  contact_type: "organization" | "my_contact";
  name: string;
  notes?: string | null;
  company_id?: string | null;
  company_name?: string | null;
  emails?: string[];
  phone_numbers?: string[];
  designation?: string | null;
  source?: "file" | "form" | null;
  metadata?: ContactMetadata | null;
  accessibility?: string[] | null;
  assigned_to?: string | null;
  assigned_by?: string | null;
  created_by: string;
  address?: ContactAddress | null;
  updated_at?: Date | null;
}

type NormalizedContactPayload = {
  name?: string;
  notes?: string | null;
  company_name?: string;
  company_details?: UpdateContactInput["company_details"];
  designation?: string | null;
  source?: "file" | "form" | null;
  metadata?: ContactMetadata | null;
  accessibility?: string[];
  emails?: string[];
  phone_numbers?: string[];
  address?: {
    city?: string | null;
    state?: string | null;
    pin_code?: string | null;
  };
};

const getChangedUpdatePayload = (
  existingContact: ExistingContact,
  payload: NormalizedContactPayload,
) => {
  const changedFields: Record<string, unknown> & {
    address?: Record<string, string | null | undefined>;
  } = {};

  if (
    payload.name !== undefined &&
    payload.name !== existingContact.name
  ) {
    changedFields.name = payload.name;
  }

  if (
    payload.notes !== undefined &&
    payload.notes !== (existingContact.notes ?? null)
  ) {
    changedFields.notes = payload.notes;
  }

  if (
    payload.company_name !== undefined &&
    payload.company_name !== String(existingContact.company_name ?? "").trim()
  ) {
    changedFields.company_name = payload.company_name;
  }

  if (
    payload.designation !== undefined &&
    payload.designation !== (existingContact.designation ?? null)
  ) {
    changedFields.designation = payload.designation;
  }

  if (
    payload.source !== undefined &&
    payload.source !== (existingContact.source ?? null)
  ) {
    changedFields.source = payload.source;
  }

  if (
    payload.metadata !== undefined &&
    !areMetadataEqual(payload.metadata, existingContact.metadata)
  ) {
    changedFields.metadata = payload.metadata;
  }

  if (
    payload.accessibility !== undefined &&
    !areStringArraysEqual(payload.accessibility, existingContact.accessibility ?? [])
  ) {
    changedFields.accessibility = payload.accessibility;
  }

  if (
    payload.emails !== undefined &&
    !areStringArraysEqual(payload.emails, existingContact.emails ?? [])
  ) {
    changedFields.emails = payload.emails;
  }

  if (
    payload.phone_numbers !== undefined &&
    !areStringArraysEqual(payload.phone_numbers, existingContact.phone_numbers ?? [])
  ) {
    changedFields.phone_numbers = payload.phone_numbers;
  }

  if (
    payload.address !== undefined &&
    !areAddressesEqual(payload.address, existingContact.address)
  ) {
    const changedAddress: Record<string, string | null | undefined> = {};
    const existingAddress = existingContact.address ?? {};

    if (
      payload.address.city !== undefined &&
      payload.address.city !== (existingAddress.city ?? null)
    ) {
      changedAddress.city = payload.address.city;
    }
    if (
      payload.address.state !== undefined &&
      payload.address.state !== (existingAddress.state ?? null)
    ) {
      changedAddress.state = payload.address.state;
    }
    if (
      payload.address.pin_code !== undefined &&
      payload.address.pin_code !== (existingAddress.pin_code ?? null)
    ) {
      changedAddress.pin_code = payload.address.pin_code;
    }

    if (Object.keys(changedAddress).length > 0) {
      changedFields.address = changedAddress;
    }
  }

  return changedFields;
};

const normalizeMultiValueInput = (value?: string | string[]) => {
  if (value === undefined) return undefined;

  const values = Array.isArray(value) ? value : [value];
  return values
    .flatMap((item: string) => item.split(/[,\n;\r]+/))
    .map((item: string) => item.trim())
    .filter(Boolean);
};

const normalizeEmails = (emails?: string | string[]) =>
  normalizeMultiValueInput(emails)?.map((email: string) => email.toLowerCase());

const normalizePhoneNumbers = (phoneNumbers?: string | string[]) =>
  normalizeMultiValueInput(phoneNumbers);

const hasDuplicateValues = (values: string[]) =>
  new Set(values).size !== values.length;

export interface CurrentUser {
  id: string;
  role?: string;
  permissions?: string[];
}

const updateContactUsecase = ({
  contactModel,
  followUpModel,
  companyCrudModel,
  sendNotificationsUsecase,
  NotFoundError,
  ValidationError,
  AuthorizationError,
  logger,
}: any) => {
  return async (id: string, data: UpdateContactInput, currentUser: CurrentUser) => {
    const {
      contact: existingContact,
      contactType,
    } = await resolveContactById(contactModel, id, data.contact_type);
    if (!existingContact) {
      throw new NotFoundError("Contact");
    }

    const { canUpdateAll, canUpdateScoped } = getContactUpdateAccess(currentUser);

    if (!canUpdateAll) {
      if (
        !canUpdateScoped ||
        !canAccessScopedContact(contactType, existingContact, currentUser)
      ) {
        throw new AuthorizationError(
          "You do not have permission to update this contact.",
        );
      }

      if (!isMyContactType(contactType)) {
        const attemptedFields = Object.entries(data)
          .filter(([, value]) => value !== undefined)
          .map(([key]) => key);

        if (attemptedFields.length > 0) {
          throw new AuthorizationError(
            "Assigned users do not have permission to update this contact.",
          );
        }
      }
    }

    const normalizedName = (data.name ?? data.first_name)?.trim();
    if (
      (data.name !== undefined || data.first_name !== undefined) &&
      !normalizedName
    ) {
      throw new ValidationError("Name cannot be empty");
    }

    const normalizedCompanyName = data.company_name?.trim();
    const emails = normalizeEmails(data.emails ?? data.email);
    const phoneNumbers = normalizePhoneNumbers(data.phone_numbers ?? data.phone_number);
    const companyEmails = normalizeEmails(data.company_details?.emails);
    const companyPhones = normalizePhoneNumbers(data.company_details?.phones);
    const shouldUpdateLinkedCompanyName =
      normalizedCompanyName !== undefined &&
      Boolean(existingContact.company_id) &&
      Boolean(normalizedCompanyName) &&
      normalizedCompanyName.toLowerCase() !==
        String(existingContact.company_name ?? "").trim().toLowerCase();

    if (data.company_name !== undefined && !normalizedCompanyName) {
      throw new ValidationError("Company name cannot be empty");
    }

    if (emails && hasDuplicateValues(emails)) {
      throw new ValidationError("Contact emails must be unique");
    }

    if (phoneNumbers && hasDuplicateValues(phoneNumbers)) {
      throw new ValidationError("Contact phone numbers must be unique");
    }

    if (companyEmails && hasDuplicateValues(companyEmails)) {
      throw new ValidationError("Company emails must be unique");
    }

    if (companyPhones && hasDuplicateValues(companyPhones)) {
      throw new ValidationError("Company phone numbers must be unique");
    }

    if (!isMyContactType(contactType) && emails && emails.length > 0) {
      const currentEmails = (existingContact.emails ?? []).map((email: string) =>
        email.trim().toLowerCase(),
      );
      const hasEmailChange =
        emails.length !== currentEmails.length ||
        emails.some((email: string, index: number) => email !== currentEmails[index]);

      if (hasEmailChange) {
        const existingContactByEmail = await contactModel.findByAnyEmail(
          emails,
          contactType,
          isMyContactType(contactType) ? currentUser.id : undefined,
          id,
        );
        if (existingContactByEmail && existingContactByEmail.id !== id) {
          throw new ValidationError(
            "You cannot update the contact with this email because it already exists",
          );
        }
      }
    }

    if (!isMyContactType(contactType) && phoneNumbers && phoneNumbers.length > 0) {
      const currentPhoneNumbers = (existingContact.phone_numbers ?? []).map(
        (phone: string) => phone.trim(),
      );
      const hasPhoneChange =
        phoneNumbers.length !== currentPhoneNumbers.length ||
        phoneNumbers.some((phone: string, index: number) => phone !== currentPhoneNumbers[index]);

      if (hasPhoneChange) {
        const existingContactByPhone =
          await contactModel.findByAnyPhoneNumber(
            phoneNumbers,
            contactType,
            isMyContactType(contactType) ? currentUser.id : undefined,
            id,
          );
        if (existingContactByPhone && existingContactByPhone.id !== id) {
          throw new ValidationError(
            "You cannot update the contact with this phone number because it already exists",
          );
        }
      }
    }

    if (shouldUpdateLinkedCompanyName) {
      const duplicateCompany = await companyCrudModel.findByName(
        normalizedCompanyName,
      );

      if (duplicateCompany && duplicateCompany.id !== existingContact.company_id) {
        throw new ValidationError("A company with this name already exists");
      }

      await companyCrudModel.update(existingContact.company_id as string, {
        name: normalizedCompanyName,
        updated_by: currentUser.id,
      });
    }

    const normalizedPayload: NormalizedContactPayload = {
      name: normalizedName,
      notes:
        data.notes !== undefined || data.description !== undefined
          ? (data.notes ?? data.description)?.trim() || null
          : undefined,
      company_name: normalizedCompanyName,
      company_details: data.company_details
        ? {
            ...data.company_details,
            website: data.company_details.website?.trim(),
            emails: companyEmails,
            phones: companyPhones,
          }
        : undefined,
      designation:
        data.designation !== undefined
          ? data.designation?.trim() || null
          : undefined,
      source:
        data.source !== undefined
          ? data.source ?? null
          : undefined,
      metadata: data.metadata,
      accessibility: data.accessibility,
      emails,
      phone_numbers: phoneNumbers,
      address: normalizeAddressUpdate(data),
    };

    const changedPayload = getChangedUpdatePayload(
      existingContact,
      normalizedPayload,
    );

    const newlySharedUserIds =
      changedPayload.accessibility !== undefined
        ? (changedPayload.accessibility as string[]).filter(
            (userId) => !(existingContact.accessibility ?? []).includes(userId),
          )
        : [];

    const linkedCompanyNameUpdated = shouldUpdateLinkedCompanyName;

    if (existingContact.company_id && normalizedCompanyName !== undefined) {
      delete changedPayload.company_name;
    }

    const updatedFieldNames = buildUpdatedFieldNames(changedPayload, {
      linkedCompanyNameUpdated,
    });

    if (Object.keys(changedPayload).length === 0 && !linkedCompanyNameUpdated) {
      logger.info("No contact changes detected", {
        id,
        userId: currentUser.id,
      });

      return {
        data: {
          id,
        },
        message: "No changes detected",
      };
    }

    if (Object.keys(changedPayload).length === 0 && linkedCompanyNameUpdated) {
      logger.info("Linked company name updated through contact update", {
        id,
        userId: currentUser.id,
        updatedFields: updatedFieldNames,
      });

      return {
        data: {
          id,
          company_name: normalizedCompanyName ?? null,
        },
        message: buildUpdateMessage(updatedFieldNames),
      };
    }

    let contact = await contactModel.update(id, {
      contact_type: contactType,
      ...changedPayload,
      updated_by: currentUser.id,
    });

    if (!contact) {
      throw new NotFoundError("Contact");
    }

    logger.info("Contact updated successfully", {
      id,
      userId: currentUser.id,
      updatedFields: updatedFieldNames,
    });

    const accessibilityUsersToNotify =
      isMyContactType(contactType)
        ? (contact.accessibility ?? existingContact.accessibility ?? []).filter(
            (userId : any) =>
              userId !== currentUser.id && !newlySharedUserIds.includes(userId),
          )
        : [];

    if (accessibilityUsersToNotify.length > 0) {
      await sendNotificationsUsecase({
        userIds: accessibilityUsersToNotify,
        title: "Shared contact updated",
        body: `${contact.name} has been updated in My Contact.`,
        data: {
          type: "contact_updated",
          contactId: id,
          contactType,
        },
        excludeUserId: currentUser.id,
      });
    }

    if (
      isMyContactType(contactType) &&
      newlySharedUserIds.length > 0
    ) {
      await sendNotificationsUsecase({
        userIds: newlySharedUserIds,
        title: "New shared contact",
        body: `${contact.name} has been shared with you in My Contact.`,
        data: {
          type: "contact_shared",
          contactId: id,
          contactType,
        },
        excludeUserId: currentUser.id,
      });
    }

    return {
      data: buildUpdatedFieldsResponse(id, contact, changedPayload, {
        linkedCompanyNameUpdated,
      }),
      message: buildUpdateMessage(updatedFieldNames),
    };
  };
};

export default updateContactUsecase;
