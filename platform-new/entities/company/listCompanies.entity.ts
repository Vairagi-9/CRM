const ALLOWED_SORT_COLUMNS = ["name", "city", "state", "created_at", "updated_at"];

const listCompaniesEntityFactory = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "project_id",
        query: true,
        nullable: true,
        message: "Invalid project ID format",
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

  ExpressValidator.stringValidator(
    [
      {
        name: "search",
        query: true,
        nullable: true,
        maxLength: 255,
        message: "Search query cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "company_name",
        query: true,
        nullable: true,
        maxLength: 255,
        message: "Company name query cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "address",
        query: true,
        nullable: true,
        maxLength: 255,
        message: "Address query cannot exceed 255 characters",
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
          (value: string) => !value || ALLOWED_SORT_COLUMNS.includes(value),
        ],
      },
      {
        name: "sortOrder",
        query: true,
        nullable: true,
        message: "Sort order must be asc or desc",
        customValidators: [
          (value: string) => !value || ["asc", "desc"].includes(value.toLowerCase()),
        ],
      },
    ],
    validations,
  );

  ExpressValidator.booleanValidator(
    [
      {
        name: "has_projects",
        query: true,
        nullable: true,
        message: "has_projects must be a boolean",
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
        name: "created_start_date",
        query: true,
        nullable: true,
        message: "Invalid created_start_date format",
      },
      {
        name: "created_end_date",
        query: true,
        nullable: true,
        message: "Invalid created_end_date format",
      },
      {
        name: "updated_start_date",
        query: true,
        nullable: true,
        message: "Invalid updated_start_date format",
      },
      {
        name: "updated_end_date",
        query: true,
        nullable: true,
        message: "Invalid updated_end_date format",
      },
    ],
    validations,
  );

  return validations;
};

export default listCompaniesEntityFactory;
