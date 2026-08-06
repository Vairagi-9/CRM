const ALLOWED_SORT_FIELDS = [
  "created_at",
  "updated_at",
  "start_date",
  "end_date",
  "target_amount",
  "report_name",
  "report_year",
  "period_type",
  "week_number",
];

const ALLOWED_PERIOD_TYPES = ["year", "quarter", "month", "week"];
const ALLOWED_STATUS_VALUES = ["ahead", "behind", "achieved"];

const salesTargetFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "assigned_to_user_id",
        query: true,
        nullable: true,
        message: "assigned_to_user_id must be a valid UUID",
      },
      {
        name: "assigned_by_user_id",
        query: true,
        nullable: true,
        message: "assigned_by_user_id must be a valid UUID",
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      { name: "report_year", query: true, nullable: true, maxLength: 9, message: "Invalid report_year filter" },
      {
        name: "period_type",
        query: true,
        nullable: true,
        message: "Invalid period_type filter",
        customValidators: [
          (value: string) => {
            if (value && !ALLOWED_PERIOD_TYPES.includes(String(value).toLowerCase())) {
              throw new Error("Invalid period_type filter");
            }
            return true;
          },
        ],
      },
      {
        name: "status",
        query: true,
        nullable: true,
        message: "status must be one of: ahead, behind, achieved",
        customValidators: [
          (value: string) => {
            if (value && !ALLOWED_STATUS_VALUES.includes(String(value).toLowerCase())) {
              throw new Error("status must be one of: ahead, behind, achieved");
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      { name: "start_date_from", query: true, nullable: true, message: "Invalid start_date_from format" },
      { name: "start_date_to", query: true, nullable: true, message: "Invalid start_date_to format" },
    ],
    validations,
  );

  ExpressValidator.numberValidator(
    [
      { name: "week_number", query: true, nullable: true, min: 1, max: 53, message: "week_number must be between 1 and 53" },
      { name: "quarter_number", query: true, nullable: true, min: 1, max: 4, message: "quarter_number must be between 1 and 4" },
      { name: "month_number", query: true, nullable: true, min: 1, max: 12, message: "month_number must be between 1 and 12" },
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

export default salesTargetFiltersEntity;
