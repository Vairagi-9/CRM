import type { CreateCompanyPayload } from "../../types/company.types";

const COMPANY_LOGO_DOCUMENT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const COMPANY_LOGO_MAX_FILE_SIZE_BYTES = 200 * 1024;
const COMPANY_LOGO_ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
]);

const normalizeWebsite = (website?: string | null) => {
  const trimmed = website?.trim();
  if (!trimmed) return undefined;
  return trimmed.replace(/\/+$/, "");
};

const normalizeEmails = (emails?: string[]) =>
  emails?.map((email) => email.trim().toLowerCase()).filter(Boolean) ?? [];

const normalizePhoneNumber = (phone: string) => {
  const digitsOnly = phone.replace(/\D/g, "");

  if (digitsOnly.length === 12 && digitsOnly.startsWith("91")) {
    return digitsOnly.slice(2);
  }

  if (digitsOnly.length === 11 && digitsOnly.startsWith("0")) {
    return digitsOnly.slice(1);
  }

  return digitsOnly;
};

const normalizePhones = (phones?: string[]) =>
  phones?.map((phone) => normalizePhoneNumber(phone.trim())).filter(Boolean) ?? [];

const hasDuplicateValues = (values: string[]) =>
  new Set(values).size !== values.length;

const isCompanyLogoDocumentId = (value: unknown) =>
  typeof value === "string" && COMPANY_LOGO_DOCUMENT_ID_PATTERN.test(value.trim());

const serializeCompanyForFrontend = (company: any) => ({
  id: company.id,
  name: company.name,
  logo: company.logo ?? null,
  website: company.website ?? null,
  address_line_1: company.address_line_1 ?? null,
  address_line_2: company.address_line_2 ?? null,
  city: company.city ?? null,
  state: company.state ?? null,
  pin_code: company.pin_code ?? null,
  emails: Array.isArray(company.emails) ? company.emails : [],
  phones: Array.isArray(company.phones) ? company.phones : [],
  created_at: company.created_at,
  updated_at: company.updated_at ?? null,
  projects_count:
    typeof company.projects_count === "number" ? company.projects_count : undefined,
  projects: Array.isArray(company.projects) ? company.projects : undefined,
});

const createCompanyUsecaseFactory = ({
  companyCrudModel,
  documentModel,
  ValidationError,
  logger,
}: any) => {
  const validateLogoDocument = async (logo?: string) => {
    if (typeof logo !== "string" || !isCompanyLogoDocumentId(logo)) {
      return;
    }

    const document = await documentModel.findById(logo.trim());

    if (!document || document.is_deleted) {
      throw new ValidationError("Logo document not found");
    }

    const fileType = String(document.file_type ?? "").trim().toLowerCase();
    const fileSize = Number(document.file_size ?? 0);

    if (!COMPANY_LOGO_ALLOWED_MIME_TYPES.has(fileType)) {
      throw new ValidationError("Company logo must be a JPG, JPEG, or PNG image");
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > COMPANY_LOGO_MAX_FILE_SIZE_BYTES) {
      throw new ValidationError("Company logo must be 200 KB or smaller");
    }
  };

  return async (data: CreateCompanyPayload, userId: string) => {
    const name = data.name?.trim();
    const website = normalizeWebsite(data.website);
    const emails = normalizeEmails(data.emails);
    const phones = normalizePhones(data.phones);
    const logo = data.logo?.trim();

    if (!name) {
      throw new ValidationError("Company name is required");
    }

    if (hasDuplicateValues(emails)) {
      throw new ValidationError("Company emails must be unique");
    }

    if (hasDuplicateValues(phones)) {
      throw new ValidationError("Company phone numbers must be unique");
    }

    await validateLogoDocument(logo);

    const existingCompany = await companyCrudModel.findByName(name);
    if (existingCompany) {
      throw new ValidationError("A company with this name already exists");
    }

    if (website) {
      const existingWebsiteCompany = await companyCrudModel.findByWebsite(website);
      if (existingWebsiteCompany) {
        throw new ValidationError("A company with this website already exists");
      }
    }

    if (emails.length > 0) {
      const existingEmailCompany = await companyCrudModel.findByAnyEmail(emails);
      if (existingEmailCompany) {
        throw new ValidationError("A company with this email already exists");
      }
    }

    const company = await companyCrudModel.create({
      name,
      website,
      logo,
      emails,
      phones,
      address: data.address,
      created_by: userId,
    });

    logger.info("Company created successfully", {
      userId,
      companyId: company?.id,
    });

    return serializeCompanyForFrontend(company);
  };
};

export default createCompanyUsecaseFactory;
