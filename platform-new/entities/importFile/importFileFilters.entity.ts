const FILE_STATUS_VALUES = new Set([
  "new",
  "tellicalling",
  "follow_up",
  "hold",
  "cancelled",
]);

const importFileFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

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
        name: "status",
        query: true,
        nullable: true,
        message: "Invalid status",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && FILE_STATUS_VALUES.has(value),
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

export default importFileFiltersEntity;
