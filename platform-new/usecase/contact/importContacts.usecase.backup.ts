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

const normalizeHeader = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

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
  if (/^(\d)\1{9}$/.test(subscriberNumber)) return false;
  if (isSequentialPhoneNumber(subscriberNumber)) return false;
  return true;
};

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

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

const isEmptyRow = (row: Record<string, unknown>) =>
  Object.values(row).every(
    (value) =>
      value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim() === "")
  );

const importContactsUsecase = ({ contactModel, followUpModel, ValidationError, logger }: any) => {
  return async (buffer: Buffer, userId: string, contactTypeInput?: unknown) => {
    const contactType = normalizeContactType(contactTypeInput);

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
    const errors: { row_number: number; field?: string; message: string; value?: string }[] = [];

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

        const contactName = String(row.name ?? row.first_name ?? "").trim();
        if (!contactName) {
          errors.push({ 
            row_number: rowIndex + 1, 
            field: "name",
            message: "Name is required" 
          });
          continue;
        }

        const emails = parseDelimitedList(row.emails ?? row.email).map((value) => value.toLowerCase());
        const invalidEmail = emails.find((email: string) => !isValidEmail(email));
        if (invalidEmail) {
          errors.push({ 
            row_number: rowIndex + 1, 
            field: "email",
            message: "Invalid email address",
            value: invalidEmail
          });
          continue;
        }

        const phoneNumbers = parseDelimitedList(row.phone_numbers ?? row.phone_number).map((value) =>
          value.replace(/\s+/g, ""),
        );
        const invalidPhone = phoneNumbers.find((phone: string) => !isValidPhoneNumber(phone));
        if (invalidPhone) {
          errors.push({ 
            row_number: rowIndex + 1, 
            field: "phone_number",
            message: "Invalid phone number",
            value: invalidPhone
          });
          continue;
        }

        if (emails.length > 0) {
          const existingContactByEmail = await contactModel.findByAnyEmail(
            emails,
            contactType,
            contactType === "my_contact" ? userId : undefined,
          );
          if (existingContactByEmail) {
            errors.push({ 
              row_number: rowIndex + 1, 
              field: "email",
              message: `Contact already exists with this email`,
              value: emails.join(", ")
            });
            continue;
          }
        }

        if (phoneNumbers.length > 0) {
          const existingContactByPhone = await contactModel.findByAnyPhoneNumber(
            phoneNumbers,
            contactType,
            contactType === "my_contact" ? userId : undefined,
          );
          if (existingContactByPhone) {
            errors.push({ 
              row_number: rowIndex + 1, 
              field: "phone_number",
              message: `Contact already exists with this phone number`,
              value: phoneNumbers.join(", ")
            });
            continue;
          }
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
            ? {
                ...(parsedMetadata ?? {}),
                ...metadataFromColumns,
              }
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
          const contact = await contactModel.create({
            contact_type: contactType,
            name: contactName,
            company_name: String(row.company_name ?? "").trim() || null,
            designation: String(row.designation ?? "").trim() || null,
            notes: notesValue,
            emails,
            phone_numbers: phoneNumbers,
            source: contactType === "my_contact" ? "file" : undefined,
            address,
            metadata,
            status: "new",
            created_by: userId,
          });

          if (contact?.id) {
            await followUpModel.create({
              contact_id: contact.id,
              contact_type: contactType,
              status: "new",
              title: "Initial contact status",
              description: "Contact created with default follow-up status.",
              created_by: userId,
            });

            contact.status = "new";
            contact.current_status = "new";
          }

          results.push(contact);
        } catch (error: any) {
          logger.warn("Failed to import contact row", { rowIndex, error });
          errors.push({ 
            row_number: rowIndex + 1, 
            message: error?.message || "Failed to import contact row" 
          });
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
