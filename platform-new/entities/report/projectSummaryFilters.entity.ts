const ALLOWED_SORT_FIELDS = [
  "project_name",
  "order_total",
  "invoice_total",
  "remaining_amount",
  "achievement_percent",
  "status",
];

const projectSummaryFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [{ name: "search", query: true, nullable: true, maxLength: 100, message: "search is too long" }],
    validations,
  );

  ExpressValidator.numberValidator(
    [
      { name: "page", query: true, nullable: true, min: 1, message: "page must be a positive integer" },
      { name: "limit", query: true, nullable: true, min: 1, max: 100, message: "limit must be between 1 and 100" },
      { name: "minAchievementPercent", query: true, nullable: true, min: 0, max: 100, message: "minAchievementPercent must be between 0 and 100" },
      { name: "maxAchievementPercent", query: true, nullable: true, min: 0, max: 100, message: "maxAchievementPercent must be between 0 and 100" },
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
      {
        name: "status",
        query: true,
        nullable: true,
        message: "status must be not_started, in_progress, or completed",
        customValidators: [
          (value: string) => {
            if (value && !["not_started", "in_progress", "completed"].includes(value)) {
              throw new Error("status must be not_started, in_progress, or completed");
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

export default projectSummaryFiltersEntity;
