import xlsx from "xlsx";
import { validationResult } from "express-validator";
import type { ContactType } from "../../types/contact.types";
import {
  PROJECT_IMPORT_HEADERS,
  PROJECT_REQUIRED_HEADERS,
} from "./projectImport.constants";
import { ORGANIZATION_CONTACT_TYPE } from "../../utils/contactType";
import { ExpressValidatorWrapper } from "../../entities/validator/express-validator-wrapper";

const normalizeHeader = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

const parseDelimitedList = (value: unknown) => {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === "number") return [String(value)];
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const normalizeExcelDateCell = (value: unknown) => {
  if (value === undefined || value === null) return "";
  if (typeof value === "number" && Number.isFinite(value)) {
    const parsed = xlsx.SSF.parse_date_code(value);
    if (!parsed) return String(value).trim();

    const day = String(parsed.d).padStart(2, "0");
    const month = String(parsed.m).padStart(2, "0");
    const year = String(parsed.y);
    return `${day}/${month}/${year}`;
  }

  return String(value).trim();
};

const sanitizePhoneNumber = (value: string) =>
  value.replace(/[\s\-(){}[\]]+/g, "");

const getPhoneVariants = (phone: string) => {
  const sanitized = sanitizePhoneNumber(phone);

  if (/^\+91\d{10}$/.test(sanitized)) {
    const localNumber = sanitized.slice(3);
    return {
      canonical: sanitized,
      variants: [localNumber, `0${localNumber}`, `+91${localNumber}`],
    };
  }

  if (/^0\d{10}$/.test(sanitized)) {
    const localNumber = sanitized.slice(1);
    return {
      canonical: sanitized,
      variants: [localNumber, `0${localNumber}`, `+91${localNumber}`],
    };
  }

  if (/^\d{10}$/.test(sanitized)) {
    return {
      canonical: sanitized,
      variants: [sanitized, `0${sanitized}`, `+91${sanitized}`],
    };
  }

  return {
    canonical: sanitized,
    variants: sanitized ? [sanitized] : ([] as string[]),
  };
};

const projectImportPhoneValidations = ExpressValidatorWrapper.mobileNumberValidator(
  [
    {
      name: "contact_phone",
      mandatory: true,
      message: "Valid contact phone is required",
    },
  ],
  [],
);

const isValidPhoneNumber = async (phone: string) => {
  const normalized = getPhoneVariants(phone);

  for (const candidate of normalized.variants) {
    const req: any = { body: { contact_phone: candidate } };
    await Promise.all(projectImportPhoneValidations.map((validation) => validation.run(req)));
    if (validationResult(req).isEmpty()) {
      return true;
    }
  }

  return false;
};

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const SUPPORTED_IMPORT_DATE_REGEX = /^(\d{2})[/-](\d{2})[/-](\d{4})$/;

const isEmptyRow = (row: Record<string, unknown>) =>
  Object.values(row).every(
    (value) =>
      value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim() === ""),
  );

const parseSingleValue = (value: unknown) => {
  const values = parseDelimitedList(value);
  if (values.length === 0) return { value: "", tooMany: false };
  if (values.length > 1) return { value: "", tooMany: true };
  return { value: values[0], tooMany: false };
};

const hasDuplicateValues = (values: string[]) => new Set(values).size !== values.length;

const buildImportedStageTimelineEntries = ({
  stages,
  currentStage,
  changedBy,
  changedAt,
}: {
  stages: Array<{ id: string; name: string; order_number: number }>;
  currentStage: { id: string; name: string };
  changedBy: string;
  changedAt: string;
}) => {
  const sortedStages = [...stages].sort((left, right) => left.order_number - right.order_number);
  const currentStageIndex = sortedStages.findIndex((stage) => stage.id === currentStage.id);

  if (currentStageIndex === -1) {
    return [
      {
        stage_id: currentStage.id,
        stage_name: currentStage.name,
        actual_start_date: changedAt,
        actual_end_date: null,
          expected_start_date: null,
          expected_end_date: null,
        changed_by: changedBy,
        changed_at: changedAt,
          metadata: {
            stage_report: {
              expected_start_date: null,
              expected_end_date: null,
              source_type: "import",
            },
          },
      },
    ];
  }

  return sortedStages.slice(0, currentStageIndex + 1).map((stage, index) => ({
    stage_id: stage.id,
    stage_name: stage.name,
    actual_start_date: changedAt,
    actual_end_date: index === currentStageIndex ? null : changedAt,
    expected_start_date: null,
    expected_end_date: null,
    changed_by: changedBy,
    changed_at: changedAt,
    metadata: {
      stage_report: {
        expected_start_date: null,
        expected_end_date: null,
        source_type: "import",
      },
    },
  }));
};

const parseImportDate = (value: string): Date | null => {
  const match = value.match(SUPPORTED_IMPORT_DATE_REGEX);
  if (!match) return null;

  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);

  if (
    !Number.isInteger(day) ||
    !Number.isInteger(month) ||
    !Number.isInteger(year) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return parsed;
};

interface ImportProjectsDependencies {
  projectModel: {
    create: (data: any) => Promise<any>;
  };
  companyModel: {
    findByAnyEmail: (emails: string[]) => Promise<{ id: string; name: string } | null>;
    findByName: (name: string) => Promise<{ id: string; name: string } | null>;
    create: (data: Record<string, unknown>) => Promise<{ id: string; name: string } | null>;
  };
  contactModel: {
    findByAnyEmail: (
      emails: string[],
      contactType?: ContactType,
      ownerUserId?: string,
    ) => Promise<{ id: string } | null>;
    findByAnyPhoneNumber: (
      phones: string[],
      contactType?: ContactType,
      ownerUserId?: string,
    ) => Promise<{ id: string } | null>;
    findById: (
      id: string,
      contactType?: ContactType,
    ) => Promise<{ id: string; name?: string | null; company_id?: string | null } | null>;
    create: (data: Record<string, unknown>) => Promise<{ id: string } | null>;
    update: (
      id: string,
      data: Record<string, unknown>,
    ) => Promise<{ id: string; company_id?: string | null } | null>;
  };
  stageModel: {
    findByName: (name: string) => Promise<{ id: string; name: string } | null>;
    findAll: () => Promise<Array<{ id: string; name: string; order_number: number }>>;
    create: (data: { name: string }) => Promise<{ id: string; name: string } | null>;
  };
  projectTypeModel: {
    findRootByName: (name: string) => Promise<{ id: string; name: string } | null>;
    findChildByName: (name: string, parentId: string) => Promise<{ id: string; name: string } | null>;
  };
  userModel: {
    findByEmail: (email: string) => Promise<{ id: string } | null>;
  };
  buildProjectTimeline: (entries: any[]) => any;
  ValidationError: new (message: string) => Error;
  logger: {
    info: (message: string, meta?: Record<string, unknown>) => void;
    warn: (message: string, meta?: Record<string, unknown>) => void;
  };
}

const importProjectsUsecase = ({
  projectModel,
  companyModel,
  contactModel,
  stageModel,
  projectTypeModel,
  userModel,
  buildProjectTimeline,
  ValidationError,
  logger,
}: ImportProjectsDependencies) => {
  const mapImportError = (error: unknown) => {
    const message = error instanceof Error ? error.message : "";
    if (!message) return "This row could not be imported because of an unexpected error";

    if (message.includes("duplicate key value")) {
      return "This row contains a duplicate value that already exists in the system.";
    }
    if (message.includes("projects_company_id_fkey")) {
      return "Company reference failed while creating the project.";
    }
    if (message.includes("projects_stage_id_fkey")) {
      return "Stage reference failed while creating the project.";
    }
    if (message.includes("projects_project_type_id_fkey")) {
      return "Project type reference failed while creating the project.";
    }
    if (message.includes("projects_project_subtype_id_fkey")) {
      return "Project subtype reference failed while creating the project.";
    }
    if (message.includes("contacts_id")) {
      return "Contact reference failed while creating the project.";
    }
    return `This row could not be imported: ${message}`;
  };

  return async (buffer: Buffer, userId: string) => {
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
    const duplicateHeaders = normalizedHeaders.filter(
      (header, index) => header && normalizedHeaders.indexOf(header) !== index,
    );

    if (duplicateHeaders.length) {
      throw new ValidationError(
        `Duplicate headers are not allowed: ${Array.from(new Set(duplicateHeaders)).join(", ")}`,
      );
    }

    const missingHeaders = PROJECT_REQUIRED_HEADERS.filter(
      (header) => !normalizedHeaders.includes(header),
    );
    if (missingHeaders.length) {
      throw new ValidationError(`Missing required headers: ${missingHeaders.join(", ")}`);
    }

    const unsupportedHeaders = normalizedHeaders.filter(
      (header) => header && !PROJECT_IMPORT_HEADERS.includes(header),
    );
    if (unsupportedHeaders.length) {
      throw new ValidationError(`Unsupported headers: ${unsupportedHeaders.join(", ")}`);
    }

    const hasAtLeastOneDataRow = rows
      .slice(1)
      .some((rowValues) => {
        const row: Record<string, unknown> = {};
        normalizedHeaders.forEach((header, index) => {
          if (!header) return;
          row[header] = (rowValues as unknown[])[index];
        });
        return !isEmptyRow(row);
      });

    if (!hasAtLeastOneDataRow) {
      throw new ValidationError("Import file has no data rows");
    }

    const results: unknown[] = [];
    const errors: { row_number: number; message: string }[] = [];

    const companyByEmail = new Map<string, { id: string; name: string }>();
    const companyByName = new Map<string, { id: string; name: string }>();
    const contactByEmail = new Map<string, { id: string }>();
    const contactByPhone = new Map<string, { id: string }>();
    const stageByName = new Map<string, { id: string; name: string }>();
    const typeByName = new Map<string, { id: string; name: string }>();
    const subtypeByKey = new Map<string, { id: string; name: string }>();
    const userByEmail = new Map<string, { id: string }>();
    let orderedStagesCache: Array<{ id: string; name: string; order_number: number }> | null = null;

    const CHUNK_SIZE = 100;
    for (let chunkStart = 1; chunkStart < rows.length; chunkStart += CHUNK_SIZE) {
      const chunkEnd = Math.min(rows.length, chunkStart + CHUNK_SIZE);
      for (let rowIndex = chunkStart; rowIndex < chunkEnd; rowIndex += 1) {
        const rowValues = rows[rowIndex] as unknown[];
        const row: Record<string, unknown> = {};
        const rowErrors: string[] = [];

        normalizedHeaders.forEach((header, index) => {
          if (!header) return;
          row[header] = rowValues[index];
        });

        if (isEmptyRow(row)) {
          continue;
        }

        const projectName = String(row.project_name ?? "").trim();
        const companyName = String(row.company_name ?? "").trim();
        const stageName = String(row.stage_name ?? "").trim();
        const contactName = String(row.contact_name ?? "").trim();
        const companyEmail = String(row.company_email ?? "").trim().toLowerCase();
        const projectTypeName = String(row.project_type ?? "").trim();
        const projectSubtypeName = String(row.project_subtype ?? "").trim();

        if (!projectName) {
          rowErrors.push("Project name is required");
        }
        if (!companyName) {
          rowErrors.push("Company name is required");
        }
        if (!stageName) {
          rowErrors.push("Stage name is required");
        }
        if (!contactName) {
          rowErrors.push("Contact name is required");
        }
        if (!companyEmail || !isValidEmail(companyEmail)) {
          rowErrors.push("Valid company email is required");
        }
        if (!projectTypeName) {
          rowErrors.push("Project type is required");
        }
        if (!projectSubtypeName) {
          rowErrors.push("Project subtype is required");
        }

        const contactEmailParsed = parseSingleValue(row.contact_email);
        if (contactEmailParsed.tooMany) {
          rowErrors.push("Only one contact email is allowed");
        }
        const contactEmail = contactEmailParsed.value.trim().toLowerCase();
        if (!contactEmail || !isValidEmail(contactEmail)) {
          rowErrors.push("Valid contact email is required");
        }

        const contactPhoneParsed = parseSingleValue(row.contact_phone);
        if (contactPhoneParsed.tooMany) {
          rowErrors.push("Only one contact phone is allowed");
        }
        const normalizedContactPhone = getPhoneVariants(contactPhoneParsed.value);
        const contactPhone = normalizedContactPhone.canonical;
        if (!contactPhone || !(await isValidPhoneNumber(contactPhone))) {
          rowErrors.push("Valid contact phone is required");
        }

        const acCapacityRaw = String(row.ac_capacity ?? "").trim();
        const dcCapacityRaw = String(row.dc_capacity ?? "").trim();

        const commissioningRaw = normalizeExcelDateCell(row.commissioning_date);
        const hasSupportedDateFormat = SUPPORTED_IMPORT_DATE_REGEX.test(commissioningRaw);
        if (
          commissioningRaw &&
          !hasSupportedDateFormat
        ) {
          rowErrors.push("commissioning_date must be in DD/MM/YYYY or DD-MM-YYYY format");
        }
        const commissioningDate =
          commissioningRaw.length > 0 && hasSupportedDateFormat
            ? parseImportDate(commissioningRaw)
            : null;
        if (commissioningRaw && hasSupportedDateFormat && !commissioningDate) {
          rowErrors.push("commissioning_date is invalid");
        }

        const assignedEmails = parseDelimitedList(row.assigned_to_emails)
          .map((value) => value.toLowerCase())
          .filter(Boolean);
        if (assignedEmails.some((email) => !isValidEmail(email))) {
          rowErrors.push("assigned_to_emails must contain valid email addresses only");
        }
        if (hasDuplicateValues(assignedEmails)) {
          rowErrors.push("assigned_to_emails must not contain duplicate email addresses");
        }

        if (rowErrors.length > 0) {
          rowErrors.forEach((message) => {
            errors.push({ row_number: rowIndex + 1, message });
          });
          continue;
        }

        try {
          let companyMatchedByEmail = false;
          let companyWasCreated = false;
          let company =
            companyByEmail.get(companyEmail) ??
            (await companyModel.findByAnyEmail([companyEmail]));
          companyMatchedByEmail = Boolean(company);

          if (!company) {
            company =
              companyByName.get(companyName.toLowerCase()) ??
              (await companyModel.findByName(companyName));
          }

          if (!company) {
            try {
              company = await companyModel.create({
                name: companyName,
                emails: [companyEmail],
                created_by: userId,
              });
              companyWasCreated = Boolean(company);
            } catch (error) {
              errors.push({
                row_number: rowIndex + 1,
                message: `Failed to create company "${companyName}"`,
              });
              logger.warn("Failed to create company during project import", {
                rowIndex,
                companyName,
                error,
              });
              continue;
            }
          }

          if (!company) {
            errors.push({
              row_number: rowIndex + 1,
              message: `Company "${companyName}" could not be found or created`,
            });
            continue;
          }

          if (companyMatchedByEmail || companyWasCreated) {
            companyByEmail.set(companyEmail, company);
          }
          companyByName.set(companyName.toLowerCase(), company);

          let contactMatchedByEmail = false;
          const contactByMatchedEmail =
            contactByEmail.get(contactEmail) ??
            (await contactModel.findByAnyEmail([contactEmail], ORGANIZATION_CONTACT_TYPE));
          contactMatchedByEmail = Boolean(contactByMatchedEmail);
          const phoneLookupVariants = normalizedContactPhone.variants;
          let contactMatchedByPhone = false;
          const contactByMatchedPhone =
            contactByPhone.get(contactPhone) ??
            (await contactModel.findByAnyPhoneNumber(
              phoneLookupVariants,
              ORGANIZATION_CONTACT_TYPE,
            ));
          contactMatchedByPhone = Boolean(contactByMatchedPhone);

          if (
            contactByMatchedEmail &&
            contactByMatchedPhone &&
            contactByMatchedEmail.id !== contactByMatchedPhone.id
          ) {
            errors.push({
              row_number: rowIndex + 1,
              message:
                "contact_email and contact_phone refer to different existing contacts",
            });
            continue;
          }

          let contact = contactByMatchedEmail ?? contactByMatchedPhone;
          let contactWasCreated = false;

          if (contact) {
            const existingContact = await contactModel.findById(
              contact.id,
              ORGANIZATION_CONTACT_TYPE,
            );

            if (!existingContact) {
              errors.push({
                row_number: rowIndex + 1,
                message: `Contact "${contactName}" could not be found in organization contacts`,
              });
              continue;
            }

            if (!existingContact.company_id) {
              try {
                const updatedContact = await contactModel.update(existingContact.id, {
                  contact_type: ORGANIZATION_CONTACT_TYPE,
                  company_id: company.id,
                  updated_by: userId,
                });

                if (!updatedContact) {
                  errors.push({
                    row_number: rowIndex + 1,
                    message: `Contact "${contactName}" could not be linked to company "${companyName}"`,
                  });
                  continue;
                }

                contact = updatedContact;
              } catch (error) {
                errors.push({
                  row_number: rowIndex + 1,
                  message: `Failed to link contact "${contactName}" to company "${companyName}"`,
                });
                logger.warn("Failed to link contact to company during project import", {
                  rowIndex,
                  contactId: existingContact.id,
                  companyId: company.id,
                  error,
                });
                continue;
              }
            } else if (existingContact.company_id !== company.id) {
              const existingContactName = String(
                existingContact.name ?? existingContact.id,
              ).trim();
              errors.push({
                row_number: rowIndex + 1,
                message: `Provided contact name (${contactName}) matches existing contact (${existingContactName}) by phone/email, and that existing contact already belongs to another company`,
              });
              continue;
            } else {
              contact = existingContact;
            }
          }

          if (!contact) {
            try {
              contact = await contactModel.create({
                contact_type: ORGANIZATION_CONTACT_TYPE,
                name: contactName,
                company_id: company.id,
                emails: [contactEmail],
                phone_numbers: [contactPhone],
                created_by: userId,
              });
              contactWasCreated = Boolean(contact);
            } catch (error) {
              errors.push({
                row_number: rowIndex + 1,
                message: `Failed to create contact "${contactName}"`,
              });
              logger.warn("Failed to create contact during project import", {
                rowIndex,
                contactName,
                contactEmail,
                contactPhone,
                error,
              });
              continue;
            }
          }

          if (!contact) {
            errors.push({
              row_number: rowIndex + 1,
              message: `Contact "${contactName}" could not be found or created`,
            });
            continue;
          }

          if (contactMatchedByEmail || contactWasCreated) {
            contactByEmail.set(contactEmail, contact);
          }
          if (contactMatchedByPhone || contactWasCreated) {
            normalizedContactPhone.variants.forEach((variant) => {
              contactByPhone.set(variant, contact);
            });
          }

          let stage =
            stageByName.get(stageName.toLowerCase()) ??
            (await stageModel.findByName(stageName));

          let stageWasCreated = false;
          if (!stage) {
            try {
              stage = await stageModel.create({ name: stageName });
              stageWasCreated = true;
            } catch (error) {
              errors.push({
                row_number: rowIndex + 1,
                message: `Failed to create stage "${stageName}"`,
              });
              logger.warn("Failed to create stage during project import", {
                rowIndex,
                stageName,
                error,
              });
              continue;
            }
          }

          if (!stage) {
            errors.push({
              row_number: rowIndex + 1,
              message: `Stage "${stageName}" could not be found or created`,
            });
            continue;
          }

          stageByName.set(stageName.toLowerCase(), stage);

          if (!orderedStagesCache || !orderedStagesCache.some((item) => item.id === stage.id)) {
            orderedStagesCache = await stageModel.findAll();
          }

          let projectType =
            typeByName.get(projectTypeName.toLowerCase()) ??
            (await projectTypeModel.findRootByName(projectTypeName));

          if (!projectType) {
            errors.push({
              row_number: rowIndex + 1,
              message: `Project type "${projectTypeName}" was not found`,
            });
            continue;
          }

          typeByName.set(projectTypeName.toLowerCase(), projectType);

          const subtypeKey = `${projectType.id}:${projectSubtypeName.toLowerCase()}`;
          const projectSubtype =
            subtypeByKey.get(subtypeKey) ??
            (await projectTypeModel.findChildByName(projectSubtypeName, projectType.id));

          if (!projectSubtype) {
            errors.push({
              row_number: rowIndex + 1,
              message: `Project subtype "${projectSubtypeName}" does not belong to project type "${projectTypeName}"`,
            });
            continue;
          }

          subtypeByKey.set(subtypeKey, projectSubtype);

          const assignedUserIds: string[] = [];
          for (const email of assignedEmails) {
            const cachedUser = userByEmail.get(email);
            if (cachedUser) {
              assignedUserIds.push(cachedUser.id);
              continue;
            }

            const user = await userModel.findByEmail(email);
            if (!user) {
              errors.push({
                row_number: rowIndex + 1,
                message: `Assigned user with email "${email}" was not found`,
              });
              continue;
            }

            userByEmail.set(email, user);
            assignedUserIds.push(user.id);
          }

          if (
            assignedEmails.length > 0 &&
            assignedUserIds.length !== assignedEmails.length
          ) {
            continue;
          }

          const createdAt = new Date();
          const createdAtIso = createdAt.toISOString();
          const normalizedStageName = stage.name.trim().toLowerCase();

          const timeline = buildProjectTimeline(
            stageWasCreated
              ? [
                  {
                    stage_id: stage.id,
                    stage_name: stage.name,
                    actual_start_date: createdAtIso,
                    actual_end_date: null,
                    expected_start_date: null,
                    expected_end_date: null,
                    changed_by: userId,
                    changed_at: createdAtIso,
                    metadata: {
                      stage_report: {
                        expected_start_date: null,
                        expected_end_date: null,
                        source_type: "import",
                      },
                    },
                  },
                ]
              : buildImportedStageTimelineEntries({
                  stages: orderedStagesCache ?? [],
                  currentStage: stage,
                  changedBy: userId,
                  changedAt: createdAtIso,
                }),
          );

          const project = await projectModel.create({
            name: projectName,
            description: String(row.project_description ?? "").trim() || null,
            state: String(row.state ?? "").trim() || null,
            city: String(row.city ?? "").trim() || null,
            ac_capacity: acCapacityRaw || null,
            dc_capacity: dcCapacityRaw || null,
            epc: String(row.epc ?? "").trim() || null,
            company_id: company.id,
            contacts_id: [contact.id],
            stage_id: stage.id,
            timeline,
            assigned_to: assignedUserIds,
            project_type_id: projectType.id,
            project_subtype_id: projectSubtype.id,
            created_by: userId,
            created_at: createdAt,
            commissioning_date:
              commissioningDate ??
              (normalizedStageName === "commissioning" ? createdAt : null),
          });

          if (!project) {
            errors.push({
              row_number: rowIndex + 1,
              message: `Failed to create project "${projectName}"`,
            });
            continue;
          }

          results.push(project);
        } catch (error) {
          logger.warn("Failed to import project row", { rowIndex, error });
          errors.push({ row_number: rowIndex + 1, message: mapImportError(error) });
        }
      }
    }

    logger.info("Projects import completed", {
      userId,
      imported: results.length,
      failed: errors.length,
    });

    const failedRows = new Set(errors.map((error) => error.row_number)).size;

    return {
      imported_count: results.length,
      failed_count: failedRows,
      errors,
    };
  };
};

export default importProjectsUsecase;
