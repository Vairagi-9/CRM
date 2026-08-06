import type { ContactType } from "../types/contact.types";
import type { FollowUpContactType } from "../types/followUp.types";
import {
  FILE_CONTACT_TYPE,
  LEAD_CONTACT_TYPE,
  MY_CONTACT_TYPE,
  ORGANIZATION_CONTACT_TYPE,
  normalizeContactType,
  normalizeFollowUpContactType,
} from "./contactType";

const hasProvidedContactType = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export const resolveContactById = async (
  contactModel: { findById: (id: string, contactType: ContactType) => Promise<any> },
  id: string,
  contactTypeInput?: unknown,
) => {
  if (hasProvidedContactType(contactTypeInput)) {
    const contactType = normalizeContactType(contactTypeInput);
    const contact = await contactModel.findById(id, contactType);

    return {
      contact,
      contactType,
    };
  }

  for (const contactType of [ORGANIZATION_CONTACT_TYPE, MY_CONTACT_TYPE] as const) {
    const contact = await contactModel.findById(id, contactType);
    if (contact) {
      return {
        contact,
        contactType,
      };
    }
  }

  return {
    contact: null,
    contactType: normalizeContactType(contactTypeInput),
  };
};

export const resolveFollowUpContactById = async (
  contactModel: { findById: (id: string, contactType: ContactType) => Promise<any> },
  fileContactModel: { findById: (id: string) => Promise<any> },
  id: string,
  contactTypeInput?: unknown,
): Promise<{ contact: any; contactType: FollowUpContactType }> => {
  if (hasProvidedContactType(contactTypeInput)) {
    const contactType = normalizeFollowUpContactType(contactTypeInput);

    if (contactType === FILE_CONTACT_TYPE) {
      return {
        contact: await fileContactModel.findById(id),
        contactType,
      };
    }

    if (contactType === LEAD_CONTACT_TYPE) {
      return {
        contact: null,
        contactType,
      };
    }

    return {
      contact: await contactModel.findById(id, contactType as ContactType),
      contactType,
    };
  }

  for (const contactType of [ORGANIZATION_CONTACT_TYPE, MY_CONTACT_TYPE] as const) {
    const contact = await contactModel.findById(id, contactType);
    if (contact) {
      return {
        contact,
        contactType,
      };
    }
  }

  const fileContact = await fileContactModel.findById(id);
  if (fileContact) {
    return {
      contact: fileContact,
      contactType: FILE_CONTACT_TYPE,
    };
  }

  return {
    contact: null,
    contactType: normalizeFollowUpContactType(contactTypeInput),
  };
};
