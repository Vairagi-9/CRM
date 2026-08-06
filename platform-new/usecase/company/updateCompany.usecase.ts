import type { UpdateCompanyPayload } from "../../types/company.types";

const COMPANY_LOGO_DOCUMENT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const COMPANY_LOGO_MAX_FILE_SIZE_BYTES = 200 * 1024;
const COMPANY_LOGO_ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
]);

const normalizeWebsite = (website?: string | null) => {
  if (website === undefined) return undefined;

  const trimmed = website?.trim();
  if (!trimmed) return null;

  return trimmed.replace(/\/+$/, "");
};

const normalizeEmails = (emails?: string[]) => {
  if (emails === undefined) return undefined;

  return emails
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
};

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

const hasDuplicateValues = (values: string[]) =>
  new Set(values).size !== values.length;

const normalizePhones = (phones?: string[]) =>
  phones?.map((phone) => normalizePhoneNumber(phone.trim())).filter(Boolean);

const isCompanyLogoDocumentId = (value: unknown) =>
  typeof value === "string" &&
  COMPANY_LOGO_DOCUMENT_ID_PATTERN.test(value.trim());

const normalizeAddressUpdate = (data: UpdateCompanyPayload) => {
  const hasNestedAddress = data.address !== undefined;
  const hasFlatAddressFields =
    data.address_line_1 !== undefined ||
    data.address_line_2 !== undefined ||
    data.city !== undefined ||
    data.state !== undefined ||
    data.pin_code !== undefined;

  if (!hasNestedAddress && !hasFlatAddressFields) {
    return undefined;
  }

  return {
    address_line_1:
      data.address?.address_line_1 !== undefined
        ? data.address.address_line_1?.trim() || null
        : data.address_line_1 !== undefined
          ? data.address_line_1?.trim() || null
          : undefined,
    address_line_2:
      data.address?.address_line_2 !== undefined
        ? data.address.address_line_2?.trim() || null
        : data.address_line_2 !== undefined
          ? data.address_line_2?.trim() || null
          : undefined,
    city:
      data.address?.city !== undefined
        ? data.address.city?.trim() || null
        : data.city !== undefined
          ? data.city?.trim() || null
          : undefined,
    state:
      data.address?.state !== undefined
        ? data.address.state?.trim() || null
        : data.state !== undefined
          ? data.state?.trim() || null
          : undefined,
    pin_code:
      data.address?.pin_code !== undefined
        ? data.address.pin_code?.trim() || null
        : data.pin_code !== undefined
          ? data.pin_code?.trim() || null
          : undefined,
  };
};

const buildUpdatedFieldsResponse = (
  id: string,
  company: any,
  data: UpdateCompanyPayload,
) => {
  const response: Record<string, unknown> = {
    id,
    updated_at: company.updated_at,
  };

  if (data.name !== undefined) response.name = company.name;
  if (data.website !== undefined) response.website = company.website;
  if (data.logo !== undefined) response.logo = company.logo;
  if (data.emails !== undefined) response.emails = company.emails;
  if (data.phones !== undefined) response.phones = company.phones;
  if (data.address_line_1 !== undefined || data.address?.address_line_1 !== undefined) {
    response.address_line_1 = company.address_line_1;
  }
  if (data.address_line_2 !== undefined || data.address?.address_line_2 !== undefined) {
    response.address_line_2 = company.address_line_2;
  }
  if (data.city !== undefined || data.address?.city !== undefined) {
    response.city = company.city;
  }
  if (data.state !== undefined || data.address?.state !== undefined) {
    response.state = company.state;
  }
  if (data.pin_code !== undefined || data.address?.pin_code !== undefined) {
    response.pin_code = company.pin_code;
  }

  return response;
};

const areStringArraysEqual = (left?: string[], right?: string[]) => {
  if (left === undefined || right === undefined) return left === right;
  if (left.length !== right.length) return false;

  return left.every((value, index) => value === right[index]);
};

const getChangedUpdatePayload = (
  existingCompany: any,
  payload: {
    name?: string;
    website?: string | null;
    logo?: string | null;
    emails?: string[];
    phones?: string[];
    address?: {
      address_line_1?: string | null;
      address_line_2?: string | null;
      city?: string | null;
      state?: string | null;
      pin_code?: string | null;
    };
  },
) => {
  const changedFields: Record<string, unknown> & {
    address?: Record<string, string | null | undefined>;
  } = {};

  if (payload.name !== undefined && payload.name !== existingCompany.name) {
    changedFields.name = payload.name;
  }

  if (payload.website !== undefined && payload.website !== existingCompany.website) {
    changedFields.website = payload.website;
  }

  if (payload.logo !== undefined && payload.logo !== existingCompany.logo) {
    changedFields.logo = payload.logo;
  }

  if (
    payload.emails !== undefined &&
    !areStringArraysEqual(payload.emails, existingCompany.emails ?? [])
  ) {
    changedFields.emails = payload.emails;
  }

  if (
    payload.phones !== undefined &&
    !areStringArraysEqual(payload.phones, existingCompany.phones ?? [])
  ) {
    changedFields.phones = payload.phones;
  }

  if (payload.address) {
    const changedAddress: Record<string, string | null | undefined> = {};

    if (
      payload.address.address_line_1 !== undefined &&
      payload.address.address_line_1 !== existingCompany.address_line_1
    ) {
      changedAddress.address_line_1 = payload.address.address_line_1;
    }
    if (
      payload.address.address_line_2 !== undefined &&
      payload.address.address_line_2 !== existingCompany.address_line_2
    ) {
      changedAddress.address_line_2 = payload.address.address_line_2;
    }
    if (
      payload.address.city !== undefined &&
      payload.address.city !== existingCompany.city
    ) {
      changedAddress.city = payload.address.city;
    }
    if (
      payload.address.state !== undefined &&
      payload.address.state !== existingCompany.state
    ) {
      changedAddress.state = payload.address.state;
    }
    if (
      payload.address.pin_code !== undefined &&
      payload.address.pin_code !== existingCompany.pin_code
    ) {
      changedAddress.pin_code = payload.address.pin_code;
    }

    if (Object.keys(changedAddress).length > 0) {
      changedFields.address = changedAddress;
    }
  }

  return changedFields;
};

const updateCompanyUsecaseFactory = ({
  companyCrudModel,
  documentModel,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  const validateLogoDocument = async (logo?: string | null) => {
    if (typeof logo !== "string" || !isCompanyLogoDocumentId(logo)) {
      return;
    }

    const normalizedLogo = logo.trim();
    const document = await documentModel.findById(normalizedLogo);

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

  return async (id: string, data: UpdateCompanyPayload, userId: string) => {
    const existingCompany = await companyCrudModel.findById(id);

    if (!existingCompany) {
      throw new NotFoundError("Company");
    }

    const name = data.name?.trim();
    const website = normalizeWebsite(data.website);
    const emails = normalizeEmails(data.emails);
    const phones = normalizePhones(data.phones);
    const logo = data.logo === undefined ? undefined : data.logo?.trim() || null;

    if (data.name !== undefined && !name) {
      throw new ValidationError("Company name is required");
    }

    if (name && name.toLowerCase() !== existingCompany.name.toLowerCase()) {
      const duplicateCompany = await companyCrudModel.findByName(name);

      if (duplicateCompany && duplicateCompany.id !== id) {
        throw new ValidationError("A company with this name already exists");
      }
    }

    if (
      website &&
      website.toLowerCase() !== (existingCompany.website ?? "").trim().replace(/\/+$/, "").toLowerCase()
    ) {
      const duplicateWebsiteCompany = await companyCrudModel.findByWebsite(website);

      if (duplicateWebsiteCompany && duplicateWebsiteCompany.id !== id) {
        throw new ValidationError("A company with this website already exists");
      }
    }

    if (emails !== undefined) {
      if (hasDuplicateValues(emails)) {
        throw new ValidationError("Company emails must be unique");
      }

      const existingEmails = (existingCompany.emails ?? []).map((email: string) =>
        email.trim().toLowerCase(),
      );
      const hasEmailChange =
        emails.length !== existingEmails.length ||
        emails.some((email, index) => email !== existingEmails[index]);

      if (hasEmailChange && emails.length > 0) {
        const duplicateEmailCompany = await companyCrudModel.findByAnyEmail(emails, id);

        if (duplicateEmailCompany && duplicateEmailCompany.id !== id) {
          throw new ValidationError(
            "You cannot update the company with this email because it already exists",
          );
        }
      }
    }

    if (phones !== undefined) {
      if (hasDuplicateValues(phones)) {
        throw new ValidationError("Company phone numbers must be unique");
      }

      const existingPhones = (existingCompany.phones ?? []).map((phone: string) =>
        normalizePhoneNumber(phone.trim()),
      );
      const hasPhoneChange =
        phones.length !== existingPhones.length ||
        phones.some((phone, index) => phone !== existingPhones[index]);

      if (hasPhoneChange && phones.length > 0) {
        const duplicatePhoneCompany = await companyCrudModel.findByAnyPhone(phones, id);

        if (duplicatePhoneCompany && duplicatePhoneCompany.id !== id) {
          throw new ValidationError(
            "You cannot update the company with this phone number because it already exists",
          );
        }
      }
    }

    await validateLogoDocument(logo);

    const address = normalizeAddressUpdate(data);
    const normalizedPayload = {
      name,
      website,
      logo,
      emails,
      phones,
      address,
    };

    const changedPayload = getChangedUpdatePayload(
      existingCompany,
      normalizedPayload,
    );

    if (Object.keys(changedPayload).length === 0) {
      logger.info("No company changes detected", {
        companyId: id,
        userId,
      });

      return {
        data: {
          id,
        },
        message: "No changes detected",
      };
    }

    const company = await companyCrudModel.update(id, {
      ...changedPayload,
      updated_by: userId,
    });

    if (!company) {
      throw new NotFoundError("Company");
    }

    logger.info("Company updated successfully", {
      companyId: id,
      userId,
    });

    return {
      data: buildUpdatedFieldsResponse(id, company, data),
      message: "Company updated successfully",
    };
  };
};

export default updateCompanyUsecaseFactory;
