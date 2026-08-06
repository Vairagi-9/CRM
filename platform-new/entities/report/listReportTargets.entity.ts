const ALLOWED_SORT_FIELDS = [
  "created_at",
  "updated_at",
  "start_date",
  "end_date",
  "target_amount",
  "report_name",
  "report_year",
];

const listReportTargetsEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      { name: "search", query: true, nullable: true, maxLength: 100, message: "search is too long" },
      { name: "report_name", query: true, nullable: true, maxLength: 255, message: "Invalid report_name filter" },
      { name: "report_year", query: true, nullable: true, maxLength: 20, message: "Invalid report_year filter" },
    ],
    validations,
  );

  ExpressValidator.booleanValidator(
    [{ name: "is_active", query: true, nullable: true, message: "is_active must be a boolean" }],
    validations,
  );

  ExpressValidator.numberValidator(
    [
      { name: "page", query: true, nullable: true, min: 1, message: "page must be a positive integer" },
      { name: "limit", query: true, nullable: true, min: 1, max: 100, message: "limit must be between 1 and 100" },
    ],
    validations,
  );

  ExpressValidator.fieldExistsValidator(
    [
      {
        name: "sortBy",
        query: true,
        nullable: true,
        message: "Invalid sortBy field",
        customValidators: [
          (value: string) => {
            if (value && !ALLOWED_SORT_FIELDS.includes(value)) {
              throw new Error("Invalid sortBy field");
            }
            return true;
          },
        ],
      },
      {
        name: "sortOrder",
        query: true,
        nullable: true,
        message: "sortOrder must be asc or desc",
        customValidators: [
          (value: string) => {
            if (value && !["asc", "desc"].includes(value)) {
              throw new Error("sortOrder must be asc or desc");
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );

  return validations;
};

export default listReportTargetsEntity;
