import { isSupportedContactType } from "../../utils/contactType";

const ALLOWED_SORT_FIELDS = ["created_at", "updated_at", "name", "first_name", "assigned_at"];
const CONTACT_STATUS_VALUES = new Set([
  "new",
  "tellicalling",
  "follow_up",
  "hold",
  "converted",
  "technical_offer",
  "cancelled",
]);

const contactFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "company_id",
        query: true,
        nullable: true,
        message: "Invalid company ID format",
      },
      {
        name: "created_by",
        query: true,
        nullable: true,
        message: "Invalid created_by user ID format",
      },
      {
        name: "updated_by",
        query: true,
        nullable: true,
        message: "Invalid updated_by user ID format",
      },
      {
        name: "assigned_to",
        query: true,
        nullable: true,
        message: "Invalid assigned_to user ID format",
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "contact_type",
        query: true,
        nullable: true,
        message: "Contact type must be organization or my_contact",
        customValidators: [
          (value: unknown) => isSupportedContactType(value),
        ],
      },
      {
        name: "type",
        query: true,
        nullable: true,
        message: "Type must be temp or perm",
        customValidators: [
          (value: unknown) => !value || value === "temp" || value === "perm",
        ],
      },
      {
        name: "source",
        query: true,
        nullable: true,
        message: "Source must be file or form",
        customValidators: [
          (value: unknown) => !value || value === "file" || value === "form",
        ],
      },
      {
        name: "search",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "Search query cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "serach",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "Search query cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "designation",
        query: true,
        nullable: true,
        maxLength: 150,
        message: "Designation cannot exceed 150 characters",
        isHTML: true,
      },
      {
        name: "status",
        query: true,
        nullable: true,
        message: "Invalid contact status",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && CONTACT_STATUS_VALUES.has(value),
        ],
      },
      {
        name: "company_name",
        query: true,
        nullable: true,
        maxLength: 255,
        message: "Company name cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "created_by_name",
        query: true,
        nullable: true,
        maxLength: 255,
        message: "Created by name cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "updated_by_name",
        query: true,
        nullable: true,
        maxLength: 255,
        message: "Updated by name cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "city",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "City cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "state",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "State cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "sortBy",
        query: true,
        nullable: true,
        message: "Invalid sort field",
        customValidators: [
          (value: string) => !value || ALLOWED_SORT_FIELDS.includes(value),
        ],
      },
      {
        name: "sortOrder",
        query: true,
        nullable: true,
        message: "Sort order must be asc or desc",
        customValidators: [
          (value: string) => !value || ["asc", "desc"].includes(value),
        ],
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      {
        name: "start_date",
        query: true,
        nullable: true,
        message: "Invalid start date format",
      },
      {
        name: "end_date",
        query: true,
        nullable: true,
        message: "Invalid end date format",
      },
      {
        name: "updated_at",
        query: true,
        nullable: true,
        message: "Invalid updated_at date format",
      },
    ],
    validations,
  );


  ExpressValidator.numberValidator(
    [
      {
        name: "page",
        query: true,
        nullable: true,
        min: 1,
        message: "Page must be a positive integer",
      },
      {
        name: "limit",
        query: true,
        nullable: true,
        min: 1,
        max: 100,
        message: "Limit must be between 1 and 100",
      },
    ],
    validations,
  );

  return validations;
};

export default contactFiltersEntity;
