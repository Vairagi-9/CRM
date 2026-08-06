import xlsx from "xlsx";
import {
  CONTACT_IMPORT_REQUIRED_HEADERS,
  CONTACT_IMPORT_NAME_HEADERS,
  CONTACT_IMPORT_EMAIL_HEADERS,
  CONTACT_IMPORT_PHONE_HEADERS,
  CONTACT_IMPORT_NOTES_HEADERS,
  CONTACT_IMPORT_OPTIONAL_HEADERS,
} from "./contactImport.constants";
import { normalizeContactType } from "../../utils/contactType";

const HEADER_ALIASES: Record<string, string> = {
  company: "company_name",
  company_name: "company_name",
  companyname: "company_name",
  organization: "company_name",
  organisation: "company_name",
  name: "name",
  first_name: "first_name",
  last_name: "last_name",
  email: "emails",
  emails: "emails",
  email_address: "emails",
  email_addresses: "emails",
  phone: "phone_number",
  phone_number: "phone_number",
  phone_numbers: "phone_numbers",
  mobile: "phone_number",
  mobile_number: "phone_number",
  mobile_numbers: "phone_numbers",
  notes: "notes",
  description: "notes",
  comments: "notes",
  address: "address",
  city: "city",
  state: "state",
  pin_code: "pin_code",
  pincode: "pin_code",
  postal_code: "pin_code",
  zip: "pin_code",
  zip_code: "pin_code",
  campus_name: "campus_name",
  lead_source: "lead_source",
  metadata: "metadata",
};

const normalizeHeader = (value: unknown) => {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

  return HEADER_ALIASES[normalized] ?? normalized;
};

const parseDelimitedList = (value: unknown) => {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value.map((item: unknown) => String(item).trim()).filter(Boolean);
  if (typeof value === "number") return [String(value)];
  if (typeof value === "string") {
    return value
      .split(/[,\n;\r]+/)
      .map((item: string) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const isSequentialPhoneNumber = (phone: string) => {
  let isAscending = true;
  let isDescending = true;

  for (let index = 1; index < phone.length; index += 1) {
    const previous = Number(phone[index - 1]);
    const current = Number(phone[index]);

    if (current !== previous + 1) isAscending = false;
    if (current !== previous - 1) isDescending = false;
  }

  return isAscending || isDescending;
};

const isValidPhoneNumber = (phone: string) => {
  const normalized = phone.trim().replace(/[\s-]+/g, "");
  const subscriberNumber = /^\d{10}$/.test(normalized)
    ? normalized
    : /^\+91\d{10}$/.test(normalized)
      ? normalized.slice(3)
      : null;

  if (!subscriberNumber) return false;
  if (subscriberNumber === "1234567890" || subscriberNumber === "0123456789") return false;
  if (/^(\d)\1{9}$/.test(subscriberNumber)) return false;
  if (isSequentialPhoneNumber(subscriberNumber)) return false;
  return true;
};

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const normalizeIdentityName = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(" ");

const normalizeIdentityText = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

const dedupeNormalizedValues = (values: string[], normalizer?: (value: string) => string) => {
  const seen = new Set<string>();

  return values.filter((value) => {
    const normalized = normalizer ? normalizer(value) : value;
    if (!normalized || seen.has(normalized)) {
      return false;
    }

    seen.add(normalized);
    return true;
  });
};

const contactHasAnyEmail = (contact: any, emails: string[]) => {
  const existingEmails = dedupeNormalizedValues(
    Array.isArray(contact?.emails) ? contact.emails : [],
    (value) => value.trim().toLowerCase(),
  );

  return emails.some((email) => existingEmails.includes(email.trim().toLowerCase()));
};

const contactHasAnyPhone = (contact: any, phoneNumbers: string[]) => {
  const existingPhones = dedupeNormalizedValues(
    Array.isArray(contact?.phone_numbers) ? contact.phone_numbers : [],
    (value) => value.trim(),
  );

  return phoneNumbers.some((phone) => existingPhones.includes(phone.trim()));
};

const parseMetadataCell = (value: unknown) => {
  if (value === undefined || value === null) return value;
  if (typeof value === "object") return value;

  const normalized = String(value).trim();
  if (!normalized) return "";

  if (normalized.startsWith("{") || normalized.startsWith("[")) {
    try {
      return JSON.parse(normalized);
    } catch {
      return normalized;
    }
  }

  return normalized;
};

const parseVariantRows = (value: unknown): Array<Record<string, unknown>> => {
  if (typeof value !== "string") {
    return [];
  }

  const normalized = value.trim();
  if (!normalized.startsWith("[") || !normalized.endsWith("]")) {
    return [];
  }

  try {
    const parsed = JSON.parse(normalized) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is Record<string, unknown> =>
            Boolean(entry) && typeof entry === "object" && !Array.isArray(entry),
        )
      : [];
  } catch {
    return [];
  }
};

const normalizeMetadata = (
  value: Record<string, unknown> | Array<Record<string, unknown>> | null,
): Record<string, unknown> | Array<Record<string, unknown>> | null => {
  if (!value) {
    return null;
  }

  if (Array.isArray(value)) {
    const normalizedRows = value.flatMap((entry) => {
      const normalizedEntry = normalizeMetadata(entry);
      return Array.isArray(normalizedEntry)
        ? normalizedEntry
        : normalizedEntry
          ? [normalizedEntry]
          : [];
    });

    return normalizedRows;
  }

  const { variants, ...rest } = value;
  const normalizedRecord = Object.fromEntries(
    Object.entries(rest).filter(([, entryValue]) => entryValue !== undefined && entryValue !== null && entryValue !== ""),
  );
  const variantRows = parseVariantRows(variants);
  const hasBaseFields = Object.keys(normalizedRecord).length > 0;

  if (variantRows.length === 0) {
    return hasBaseFields ? normalizedRecord : null;
  }

  return hasBaseFields ? [normalizedRecord, ...variantRows] : variantRows;
};

const isEmptyRow = (row: Record<string, unknown>) =>
  Object.values(row).every(
    (value) =>
      value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim() === "")
  );

const importContactsUsecase = ({ contactModel, companyCrudModel, followUpModel, ValidationError, logger }: any) => {
  return async (
    buffer: Buffer,
    userId: string,
    contactTypeInput?: unknown,
    contactRecordTypeInput?: unknown,
  ) => {
    const contactType = normalizeContactType(contactTypeInput);
    const contactRecordType =
      contactRecordTypeInput === "perm" ? "perm" : "temp";

    if (!buffer?.length) {
      throw new ValidationError("Import file is required");
    }

    const workbook = xlsx.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new ValidationError("Import file has no worksheets");
    }

    const sheet = workbook.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" });

    if (rows.length < 2) {
      throw new ValidationError("Import file has no data rows");
    }

    const rawHeaderRow = rows[0] as unknown[];
    const normalizedHeaders = rawHeaderRow.map(normalizeHeader);

    const missingHeaders = CONTACT_IMPORT_REQUIRED_HEADERS.filter(
      (header) => !normalizedHeaders.includes(header),
    );
    if (missingHeaders.length) {
      throw new ValidationError(`Missing required headers: ${missingHeaders.join(", ")}`);
    }

    const hasNameHeader = CONTACT_IMPORT_NAME_HEADERS.some((header) =>
      normalizedHeaders.includes(header),
    );
    if (!hasNameHeader) {
      throw new ValidationError(
        `Missing required headers: ${CONTACT_IMPORT_NAME_HEADERS.join(" or ")}`,
      );
    }

    const hasEmailHeader = CONTACT_IMPORT_EMAIL_HEADERS.some((header) =>
      normalizedHeaders.includes(header),
    );
    if (!hasEmailHeader) {
      throw new ValidationError(
        `Missing required headers: ${CONTACT_IMPORT_EMAIL_HEADERS.join(" or ")}`,
      );
    }

    const hasPhoneHeader = CONTACT_IMPORT_PHONE_HEADERS.some((header) =>
      normalizedHeaders.includes(header),
    );
    if (!hasPhoneHeader) {
      throw new ValidationError(
        `Missing required headers: ${CONTACT_IMPORT_PHONE_HEADERS.join(" or ")}`,
      );
    }

    const supportedHeaders = new Set([
      ...CONTACT_IMPORT_REQUIRED_HEADERS,
      ...CONTACT_IMPORT_NAME_HEADERS,
      ...CONTACT_IMPORT_OPTIONAL_HEADERS,
    ]);

    logger.info("Validated contact import headers", {
      contactType,
      normalizedHeaders,
      supportedHeaders: Array.from(supportedHeaders),
    });

    const results: unknown[] = [];
    const errors: { row_number: number; message: string }[] = [];
    const importedContactsById = new Map<string, any>();
    const importedIdentityByCompany = new Set<string>();

    const CHUNK_SIZE = 100;
    for (let chunkStart = 1; chunkStart < rows.length; chunkStart += CHUNK_SIZE) {
      const chunkEnd = Math.min(rows.length, chunkStart + CHUNK_SIZE);
      for (let rowIndex = chunkStart; rowIndex < chunkEnd; rowIndex += 1) {
        const rowValues = rows[rowIndex] as unknown[];
        const row: Record<string, unknown> = {};

        normalizedHeaders.forEach((header, index) => {
          if (!header) return;
          row[header] = rowValues[index];
        });

        if (isEmptyRow(row)) {
          continue;
        }

        const contactName = [row.name, row.first_name, row.last_name]
          .map((value) => String(value ?? "").trim())
          .filter(Boolean)
          .join(" ");

        if (!contactName) {
          errors.push({ row_number: rowIndex + 1, message: "Name is required" });
          continue;
        }

        const emails = dedupeNormalizedValues(
          parseDelimitedList(row.emails ?? row.email).map((value) => value.toLowerCase()),
          (value) => value.trim().toLowerCase(),
        );
        if (emails.some((email: string) => !isValidEmail(email))) {
          errors.push({ row_number: rowIndex + 1, message: "Invalid email address" });
          continue;
        }

        const phoneNumbers = dedupeNormalizedValues(
          parseDelimitedList(row.phone_numbers ?? row.phone_number).map((value) =>
            value.replace(/\s+/g, ""),
          ),
          (value) => value.trim(),
        );
        if (emails.length === 0 && phoneNumbers.length === 0) {
          errors.push({
            row_number: rowIndex + 1,
            message: "At least one contact email or phone number is required",
          });
          continue;
        }
        if (phoneNumbers.some((phone: string) => !isValidPhoneNumber(phone))) {
          errors.push({ row_number: rowIndex + 1, message: "Invalid phone number" });
          continue;
        }

        const metadataCell = parseMetadataCell(row.metadata);
        const metadataFromColumns: Record<string, unknown> = {};
        if (row.campus_name !== undefined && String(row.campus_name ?? "").trim()) {
          metadataFromColumns.campus_name = String(row.campus_name).trim();
        }
        if (row.lead_source !== undefined && String(row.lead_source ?? "").trim()) {
          metadataFromColumns.lead_source = String(row.lead_source).trim();
        }
        Object.entries(row).forEach(([header, rawValue]) => {
          if (
            !header ||
            supportedHeaders.has(header) ||
            rawValue === undefined ||
            rawValue === null
          ) {
            return;
          }

          const normalizedValue =
            typeof rawValue === "string" ? rawValue.trim() : rawValue;

          if (normalizedValue === "") {
            return;
          }

          metadataFromColumns[header] = normalizedValue;
        });

        const parsedMetadata =
          metadataCell === undefined || metadataCell === null || metadataCell === ""
            ? null
            : typeof metadataCell === "object"
              ? metadataCell as Record<string, unknown>
              : { value: metadataCell };

        const metadata =
          parsedMetadata || Object.keys(metadataFromColumns).length > 0
            ? normalizeMetadata({
                ...(parsedMetadata ?? {}),
                ...metadataFromColumns,
              })
            : null;

        const city = String(row.city ?? "").trim() || null;
        const state = String(row.state ?? "").trim() || null;
        const pinCode = String(row.pin_code ?? "").trim() || null;

        const addressValue = String(row.address ?? "").trim();
        const addressParts = addressValue
          ? addressValue.split(",").map((part) => part.trim()).filter(Boolean)
          : [];
        const parsedAddress = (() => {
          if (addressParts.length === 0) return null;

          const parts = [...addressParts];
          const pinCandidate = parts[parts.length - 1];
          const hasPin = /^\d{5,6}$/.test(pinCandidate);
          const parsedPinCode = hasPin ? parts.pop() ?? null : null;

          const parsedState = parts.length > 0 ? parts.pop() ?? null : null;
          const parsedCity = parts.length > 0 ? parts.pop() ?? null : null;

          return {
            city: parsedCity,
            state: parsedState,
            pin_code: parsedPinCode,
          };
        })();

        const address =
          city || state || pinCode || parsedAddress
            ? {
                city: city ?? parsedAddress?.city ?? null,
                state: state ?? parsedAddress?.state ?? null,
                pin_code: pinCode ?? parsedAddress?.pin_code ?? null,
              }
            : undefined;

        const notesValue = String(row.notes ?? row.description ?? "").trim() || null;

        try {
          const ownerUserId = contactType === "my_contact" ? userId : undefined;
          const normalizedIncomingName = normalizeIdentityName(contactName);
          const incomingCompanyName = String(row.company_name ?? "").trim();
          const normalizedIncomingCompanyName = normalizeIdentityText(incomingCompanyName);
          const incomingIdentityKey = [
            normalizedIncomingName,
            emails.map((email) => email.trim().toLowerCase()).sort().join("|"),
            phoneNumbers.map((phone) => phone.trim()).sort().join("|"),
            normalizedIncomingCompanyName,
          ].join("::");
          if (importedIdentityByCompany.has(incomingIdentityKey)) {
            continue;
          }

          const matchingContacts = typeof contactModel.findAllByAnyEmailOrPhoneNumber === "function"
            ? await contactModel.findAllByAnyEmailOrPhoneNumber(
                emails,
                phoneNumbers,
                contactType,
                ownerUserId,
              )
            : [];
          importedContactsById.forEach((contact) => {
            if (
              contactHasAnyEmail(contact, emails) ||
              contactHasAnyPhone(contact, phoneNumbers)
            ) {
              matchingContacts.push(contact);
            }
          });

          const matchingSameNameContacts = matchingContacts.filter((contact: any) => {
            if (normalizeIdentityName(contact.name) !== normalizedIncomingName) {
              return false;
            }

            return (
              contactHasAnyEmail(contact, emails) ||
              contactHasAnyPhone(contact, phoneNumbers)
            );
          });
          const sameCompanyMatch = matchingSameNameContacts.find((contact: any) => {
            const normalizedExistingCompanyName = normalizeIdentityText(contact.company_name);
            return (
              normalizedIncomingCompanyName &&
              normalizedIncomingCompanyName === normalizedExistingCompanyName &&
              (contactHasAnyEmail(contact, emails) || contactHasAnyPhone(contact, phoneNumbers))
            );
          });
          const existingContact = sameCompanyMatch ?? matchingSameNameContacts[0] ?? null;

          if (existingContact) {
            const incomingEmails = dedupeNormalizedValues(emails, (value) => value.trim().toLowerCase());
            const existingEmails = dedupeNormalizedValues(
              Array.isArray(existingContact.emails) ? existingContact.emails : [],
              (value) => value.trim().toLowerCase(),
            );
            const incomingPhones = dedupeNormalizedValues(phoneNumbers, (value) => value.trim());
            const existingPhones = dedupeNormalizedValues(
              Array.isArray(existingContact.phone_numbers) ? existingContact.phone_numbers : [],
              (value) => value.trim(),
            );

            const hasNewEmails = incomingEmails.some((email) => !existingEmails.includes(email));
            const hasNewPhones = incomingPhones.some((phone) => !existingPhones.includes(phone));

            if (!hasNewEmails && !hasNewPhones) {
              importedIdentityByCompany.add(incomingIdentityKey);
              continue;
            }

            const updatedContact = await contactModel.update(existingContact.id, {
              contact_type: contactType,
              emails: hasNewEmails
                ? dedupeNormalizedValues(
                    [...existingEmails, ...incomingEmails],
                    (value) => value.trim().toLowerCase(),
                  )
                : existingEmails,
              phone_numbers: hasNewPhones
                ? dedupeNormalizedValues(
                    [...existingPhones, ...incomingPhones],
                    (value) => value.trim(),
                  )
                : existingPhones,
              type: contactRecordType,
              source: "file",
              updated_by: userId,
            });

            if (!updatedContact) {
              errors.push({
                row_number: rowIndex + 1,
                message: "Matching contact could not be updated",
              });
              continue;
            }

            importedContactsById.set(updatedContact.id, updatedContact);

            results.push(updatedContact);
            importedIdentityByCompany.add(incomingIdentityKey);
            continue;
          }

          const existingCompany = incomingCompanyName && companyCrudModel?.findByName
            ? await companyCrudModel.findByName(incomingCompanyName)
            : null;

          const importedMetadata =
            incomingCompanyName && !existingCompany?.id
              ? normalizeMetadata({
                  ...((metadata && !Array.isArray(metadata)) ? metadata : {}),
                  company_name: incomingCompanyName,
                  ...(Array.isArray(metadata) ? { variants: JSON.stringify(metadata) } : {}),
                })
              : metadata;

          const contact = await contactModel.create({
            contact_type: contactType,
            name: contactName,
            company_id: existingCompany?.id ?? null,
            company_name: existingCompany?.id ? incomingCompanyName : undefined,
            designation: String(row.designation ?? "").trim() || null,
            notes: notesValue,
            emails,
            phone_numbers: phoneNumbers,
            type: contactRecordType,
            source: "file",
            address,
            metadata: importedMetadata,
            status: "new",
            created_by: userId,
          });

          if (contact?.id) {
            importedContactsById.set(contact.id, contact);
            importedIdentityByCompany.add(incomingIdentityKey);
          }

          results.push(contact);
        } catch (error) {
          logger.warn("Failed to import contact row", { rowIndex, error });
          errors.push({ row_number: rowIndex + 1, message: "Failed to import contact row" });
        }
      }
    }

    logger.info("Contacts import completed", {
      userId,
      contactType,
      imported: results.length,
      failed: errors.length,
    });

    return {
      imported_count: results.length,
      failed_count: errors.length,
      errors,
    };
  };
};

export default importContactsUsecase;
