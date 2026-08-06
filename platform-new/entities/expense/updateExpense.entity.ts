const updateExpenseEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "phone_number",
        nullable: true,
        maxLength: 20,
        message: "phone_number must be at most 20 characters",
      },
      {
        name: "status",
        nullable: true,
        message: "Invalid expense status",
        customValidators: [
          (value: string) => {
            if (
              value &&
              ![
                "draft",
                "submitted",
                "partially_approved",
                "approved",
                "rejected",
              ].includes(String(value).toLowerCase())
            ) {
              throw new Error("Invalid expense status");
            }
            return true;
          },
        ],
      },
      {
        name: "rejection_reason",
        nullable: true,
        maxLength: 5000,
        message: "rejection_reason must be at most 5000 characters",
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "project_id",
        nullable: true,
        maxLength: 20,
        message: "project_id must be an array of unique UUIDs (max 20)",
        customValidators: [
          (value: unknown[]) => {
            if (!Array.isArray(value)) {
              throw new Error("project_id must be an array");
            }

            const uuidRegex =
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            const normalized = value.map((item) => String(item ?? "").trim()).filter(Boolean);

            if (new Set(normalized).size !== normalized.length) {
              throw new Error("project_id must not contain duplicates");
            }

            for (const id of normalized) {
              if (!uuidRegex.test(id)) {
                throw new Error("project_id contains invalid UUID");
              }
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

export default updateExpenseEntity;
