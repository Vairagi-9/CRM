import { isMyContactType, normalizeContactType } from "../../utils/contactType";

const normalizeMultiValueInput = (value?: string | string[]) => {
  if (value === undefined) return [];

  const values = Array.isArray(value) ? value : [value];
  return values
    .flatMap((item: string) => item.split(/[,\n;\r]+/))
    .map((item: string) => item.trim())
    .filter(Boolean);
};

const normalizeEmails = (emails?: string | string[]) =>
  normalizeMultiValueInput(emails).map((email: string) => email.toLowerCase());

const normalizePhoneNumbers = (phoneNumbers?: string | string[]) =>
  normalizeMultiValueInput(phoneNumbers);

const hasDuplicateValues = (values: string[]) =>
  new Set(values).size !== values.length;

const createContactUsecase = ({
  contactModel,
  followUpModel,
  sendNotificationsUsecase,
  ValidationError,
  logger,
}: any) => {
  return async (data: any, userId: string) => {
    const contactType = normalizeContactType(data.contact_type);
    const normalizedName = (data.name ?? data.first_name)?.trim();
    if (!normalizedName) {
      throw new ValidationError("Name is required");
    }

    const emails = normalizeEmails(data.emails ?? data.email);
    const phoneNumbers = normalizePhoneNumbers(data.phone_numbers ?? data.phone_number);
    const companyEmails = normalizeEmails(data.company_details?.emails);
    const companyPhones = normalizePhoneNumbers(data.company_details?.phones);

    if (hasDuplicateValues(emails)) {
      throw new ValidationError("Contact emails must be unique");
    }

    if (hasDuplicateValues(phoneNumbers)) {
      throw new ValidationError("Contact phone numbers must be unique");
    }

    if (hasDuplicateValues(companyEmails)) {
      throw new ValidationError("Company emails must be unique");
    }

    if (hasDuplicateValues(companyPhones)) {
      throw new ValidationError("Company phone numbers must be unique");
    }

    const normalizedNotes = (data.notes ?? data.description)?.trim();
    const duplicateContact = await contactModel.findDuplicateByIdentity({
      name: normalizedName,
      emails,
      phoneNumbers,
      contactType,
      ownerUserId: isMyContactType(contactType) ? userId : undefined,
    });

    if (duplicateContact?.id) {
      const mergedContact = await contactModel.mergeDuplicateContact(duplicateContact.id, {
        contact_type: contactType,
        metadata: data.metadata,
        source: data.source,
        created_by: userId,
        updated_by: userId,
      });

      logger.info("Duplicate contact merged into existing contact", {
        userId,
        contactType,
        existingContactId: duplicateContact.id,
      });

      return mergedContact;
    }

    const contact = await contactModel.create({
      contact_type: contactType,
      name: normalizedName,
      notes: normalizedNotes,
      company_name: data.company_name?.trim(),
      company_details: data.company_details
        ? {
            ...data.company_details,
            website: data.company_details.website?.trim(),
            emails: companyEmails,
            phones: companyPhones,
          }
        : undefined,
      designation: data.designation?.trim(),
      source: data.source,
      metadata: data.metadata,
      accessibility: data.accessibility,
      emails,
      phone_numbers: phoneNumbers,
      address: data.address,
      created_by: userId,
    });

    if (contact?.id) {
      if (
        isMyContactType(contactType) &&
        Array.isArray(data.accessibility) &&
        data.accessibility.length > 0
      ) {
        await sendNotificationsUsecase({
          userIds: data.accessibility,
          title: "New shared contact",
          body: `${normalizedName} has been shared with you in My Contact.`,
          data: {
            type: "contact_shared",
            contactId: contact.id,
            contactType,
          },
          excludeUserId: userId,
        });
      }
    }

    logger.info("Contact created successfully", { userId, contactType });
    return contact;
  };
};

export default createContactUsecase;
