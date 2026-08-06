const ALLOWED_SORT_FIELDS = [
  "created_at",
  "updated_at",
  "submitted_at",
  "status",
  "total_amount",
  "total_approved_amount",
  "amount_claimed",
  "amount_passed",
];
const ALLOWED_ITEM_STATUS = ["pending", "approved", "rejected"];

const ALLOWED_EXPENSE_STATUS = [
  "draft",
  "submitted",
  "partially_approved",
  "approved",
  "rejected",
];

// const ALLOWED_ITEM_STATUS = [
//   "pending",
//   "approved",
//   "rejected",
// ];

const expenseFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      { name: "created_by", query: true, nullable: true, message: "Invalid created_by format" },
      { name: "updated_by", query: true, nullable: true, message: "Invalid updated_by format" },
      { name: "approved_by", query: true, nullable: true, message: "Invalid approved_by format" },
      { name: "project_id", query: true, nullable: true, message: "Invalid project_id format" },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "project_ids",
        query: true,
        nullable: true,
        maxLength: 20,
        message: "project_ids must be an array of unique UUIDs (max 20)",
        customValidators: [
          (value: unknown[]) => {
            if (!Array.isArray(value)) {
              throw new Error("project_ids must be an array");
            }

            const uuidRegex =
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            const normalized = value.map((item) => String(item ?? "").trim()).filter(Boolean);

            if (new Set(normalized).size !== normalized.length) {
              throw new Error("project_ids must not contain duplicates");
            }

            for (const id of normalized) {
              if (!uuidRegex.test(id)) {
                throw new Error("project_ids contains invalid UUID");
              }
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "item_status",
        query: true,
        nullable: true,
        maxLength: 50,
        message: "Invalid item_status",
        customValidators: [
          (value: string) => {
            if (value && !ALLOWED_ITEM_STATUS.includes(String(value).toLowerCase())) {
              throw new Error("Invalid item_status");
            }
            return true;
          },
        ],
      },
      { name: "item_category", query: true, nullable: true, maxLength: 100, message: "Invalid item_category" },
      { name: "table_type", query: true, nullable: true, maxLength: 10, message: "Invalid table_type" },
      { name: "so_code", query: true, nullable: true, maxLength: 100, message: "Invalid so_code" },
      { name: "location", query: true, nullable: true, maxLength: 255, message: "Invalid location" },
      { name: "search", query: true, nullable: true, maxLength: 100, message: "Search query too long" },
      {
        name: "sortBy",
        query: true,
        nullable: true,
        message: "Invalid sortBy",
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
        name: "status",
        query: true,
        nullable: true,
        message: "Invalid status",
        customValidators: [
          (value: string) => {
            if (value && !ALLOWED_EXPENSE_STATUS.includes(String(value).toLowerCase())) {
              throw new Error("Invalid status");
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

  ExpressValidator.dateValidator(
    [
      { name: "start_date", query: true, nullable: true, message: "Invalid start_date format" },
      { name: "end_date", query: true, nullable: true, message: "Invalid end_date format" },
      { name: "submitted_start_date", query: true, nullable: true, message: "Invalid submitted_start_date format" },
      { name: "submitted_end_date", query: true, nullable: true, message: "Invalid submitted_end_date format" },
      { name: "approved_start_date", query: true, nullable: true, message: "Invalid approved_start_date format" },
      { name: "approved_end_date", query: true, nullable: true, message: "Invalid approved_end_date format" },
      { name: "updated_start_date", query: true, nullable: true, message: "Invalid updated_start_date format" },
      { name: "updated_end_date", query: true, nullable: true, message: "Invalid updated_end_date format" },
      { name: "item_start_date", query: true, nullable: true, message: "Invalid item_start_date format" },
      { name: "item_end_date", query: true, nullable: true, message: "Invalid item_end_date format" },
    ],
    validations,
  );

  ExpressValidator.floatValidator(
    [
      { name: "min_amount_claimed", query: true, nullable: true, min: 0, message: "min_amount_claimed must be 0 or greater" },
      { name: "max_amount_claimed", query: true, nullable: true, min: 0, message: "max_amount_claimed must be 0 or greater" },
      { name: "min_amount_passed", query: true, nullable: true, min: 0, message: "min_amount_passed must be 0 or greater" },
      { name: "max_amount_passed", query: true, nullable: true, min: 0, message: "max_amount_passed must be 0 or greater" },
      { name: "min_total_amount", query: true, nullable: true, min: 0, message: "min_total_amount must be 0 or greater" },
      { name: "max_total_amount", query: true, nullable: true, min: 0, message: "max_total_amount must be 0 or greater" },
      { name: "min_approved_amount", query: true, nullable: true, min: 0, message: "min_approved_amount must be 0 or greater" },
      { name: "max_approved_amount", query: true, nullable: true, min: 0, message: "max_approved_amount must be 0 or greater" },
      { name: "min_item_amount", query: true, nullable: true, min: 0, message: "min_item_amount must be 0 or greater" },
      { name: "max_item_amount", query: true, nullable: true, min: 0, message: "max_item_amount must be 0 or greater" },
    ],
    validations,
  );

  ExpressValidator.booleanValidator(
    [
      { name: "has_pending_items", query: true, nullable: true, message: "has_pending_items must be a boolean" },
      { name: "has_rejected_items", query: true, nullable: true, message: "has_rejected_items must be a boolean" },
    ],
    validations,
  );

  ExpressValidator.numberValidator(
    [
      { name: "page", query: true, nullable: true, min: 1, message: "page must be at least 1" },
      { name: "limit", query: true, nullable: true, min: 1, max: 100, message: "limit must be between 1 and 100" },
    ],
    validations,
  );

  return validations;
};

export default expenseFiltersEntity;
