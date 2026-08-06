import { body } from "express-validator";
import { ProjectPriority } from "../../enums";
import {
  isProjectOneOf,
  isProjectStringArray,
  isProjectUrlArray,
  isProjectUuidArray,
} from "./projectValidators";

const PROJECT_PRIORITIES = Object.values(ProjectPriority);

const updateProjectEntity = (
  ExpressValidator: any,
  {
    companyModel,
    contactModel,
    projectTypeModel,
    userModel,
  }: {
    companyModel: { findById: (id: string) => Promise<unknown> };
    contactModel: { findById: (id: string) => Promise<unknown> };
    projectTypeModel: {
      findById: (id: string) => Promise<{ id: string; parent_id?: string | null } | null>;
    };
    userModel: { findForAuth: (id: string) => Promise<{ is_active?: boolean } | null> };
  },
) => {
  const validations: any[] = [];

  const arrayFields = ["contacts_id", "assigned_to", "files", "certificate", "stage_ids"];
  arrayFields.forEach((field) => {
    validations.push(
      body(field).customSanitizer((value) => {
        if (value !== undefined && value !== null) {
          if (typeof value === "string") {
            const trimmed = value.trim();
            return trimmed ? [trimmed] : [];
          } else if (!Array.isArray(value)) {
            return [];
          }
        }
        return value;
      })
    );
  });

  ExpressValidator.stringValidator(
    [
      {
        name: "name",
        nullable: true,
        minLength: 1,
        maxLength: 255,
        message: "Project name must be between 1 and 255 characters",
        isHTML: true,
      },
      {
        name: "description",
        nullable: true,
        maxLength: 5000,
        message: "Description cannot exceed 5000 characters",
        isHTML: true,
      },
      {
        name: "state",
        nullable: true,
        maxLength: 100,
        message: "State cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "city",
        nullable: true,
        maxLength: 100,
        message: "City cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "epc",
        nullable: true,
        maxLength: 255,
        message: "EPC cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "ac_capacity",
        nullable: true,
        maxLength: 50,
        message: "AC capacity cannot exceed 50 characters",
        isHTML: true,
      },
      {
        name: "dc_capacity",
        nullable: true,
        maxLength: 50,
        message: "DC capacity cannot exceed 50 characters",
        isHTML: true,
      },
    ],
    validations,
  );

  ExpressValidator.uuidValidator(
    [
      {
        name: "company_id",
        nullable: true,
        message: "Select a valid company for this project",
        customValidators: [
          async (value: string) => !value || Boolean(await companyModel.findById(value)),
        ],
      },
      {
        name: "project_type_id",
        nullable: true,
        message: "Select a valid project type",
        customValidators: [
          async (value: string) => {
            if (!value) return true;
            const projectType = await projectTypeModel.findById(value);
            return Boolean(projectType && !projectType.parent_id);
          },
        ],
      },
      {
        name: "project_subtype_id",
        nullable: true,
        message: "Select a valid project subtype for the selected project type",
        customValidators: [
          async (value: string, { req }: any) => {
            if (!value) return true;
            if (!req.body.project_type_id) return false;
            const projectSubtype = await projectTypeModel.findById(value);
            return Boolean(
              projectSubtype &&
                projectSubtype.parent_id &&
                projectSubtype.parent_id === req.body.project_type_id,
            );
          },
        ],
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "contacts_id",
        nullable: true,
        message: "Every selected contact must be valid and linked to a company",
        customValidators: [
          isProjectUuidArray,
          async (value: unknown) => {
            if (!Array.isArray(value) || value.length === 0) return true;

            const contacts = await Promise.all(
              value.map((contactId) => contactModel.findById(String(contactId))),
            );

            return contacts.every((contact: any) => Boolean(contact?.company_id));
          },
        ],
      },
      {
        name: "assigned_to",
        nullable: true,
        message: "Assigned users must be valid active users",
        customValidators: [
          isProjectUuidArray,
          async (value: unknown) => {
            if (!Array.isArray(value) || value.length === 0) return true;

            const users = await Promise.all(
              value.map((userId) => userModel.findForAuth(String(userId))),
            );

            return users.every((user) => Boolean(user?.is_active));
          },
        ],
      },
      {
        name: "files",
        nullable: true,
        message: "Each project file must be a valid URL",
        customValidators: [isProjectUrlArray],
      },
      {
        name: "certificate",
        nullable: true,
        message: "Certificate entries must be valid file paths",
        customValidators: [isProjectStringArray],
      },
      {
        name: "stage_ids",
        nullable: true,
        message: "stage_ids must be an array of UUIDs",
        customValidators: [isProjectUuidArray],
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "priority",
        nullable: true,
        message: "Priority must be high, medium, or low",
        customValidators: [
          (value: string) =>
            !value || isProjectOneOf(value, PROJECT_PRIORITIES),
        ],
      },
    ],
    validations,
  );

  return validations;
};

export default updateProjectEntity;
