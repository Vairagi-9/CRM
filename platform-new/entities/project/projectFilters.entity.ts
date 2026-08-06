import { ProjectPriority } from "../../enums";
import { isProjectOneOf } from "./projectValidators";

const PROJECT_PRIORITIES = Object.values(ProjectPriority);
const ALLOWED_SORT_FIELDS = [
  "created_at",
  "updated_at",
  "name",
  "priority",
  "commissioning_date",
];

const projectFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "stage_id",
        query: true,
        nullable: true,
        message: "Invalid stage ID format",
      },
      {
        name: "assigned_to",
        query: true,
        nullable: true,
        message: "Invalid assigned user ID format",
      },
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
        message: "Invalid created by user ID format",
      },
      {
        name: "updated_by",
        query: true,
        nullable: true,
        message: "Invalid updated by user ID format",
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      {
        name: "created_at_from",
        query: true,
        nullable: true,
        message: "Invalid created from date format",
      },
      {
        name: "created_at_to",
        query: true,
        nullable: true,
        message: "Invalid created to date format",
      },
      {
        name: "updated_at_from",
        query: true,
        nullable: true,
        message: "Invalid updated from date format",
      },
      {
        name: "updated_at_to",
        query: true,
        nullable: true,
        message: "Invalid updated to date format",
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "search",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "Search query cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "priority",
        query: true,
        nullable: true,
        message: "Priority must be high, medium, or low",
        customValidators: [
          (value: string) =>
            !value || isProjectOneOf(value, PROJECT_PRIORITIES),
        ],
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
        name: "city",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "City cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "ac_capacity",
        query: true,
        nullable: true,
        maxLength: 50,
        message: "AC capacity cannot exceed 50 characters",
        isHTML: true,
      },
      {
        name: "dc_capacity",
        query: true,
        nullable: true,
        maxLength: 50,
        message: "DC capacity cannot exceed 50 characters",
        isHTML: true,
      },
      {
        name: "epc",
        query: true,
        nullable: true,
        maxLength: 255,
        message: "EPC search cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "sortBy",
        query: true,
        nullable: true,
        message: "Invalid sort field",
        customValidators: [
          (value: string) =>
            !value || isProjectOneOf(value, ALLOWED_SORT_FIELDS),
        ],
      },
      {
        name: "sortOrder",
        query: true,
        nullable: true,
        message: "Sort order must be asc or desc",
        customValidators: [
          (value: string) => !value || isProjectOneOf(value, ["asc", "desc"]),
        ],
      },
      {
        name: "created_period",
        query: true,
        nullable: true,
        message: "created_period must be this_week or this_month",
        customValidators: [
          (value: string) =>
            !value || isProjectOneOf(value, ["this_week", "this_month"]),
        ],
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

export default projectFiltersEntity;
