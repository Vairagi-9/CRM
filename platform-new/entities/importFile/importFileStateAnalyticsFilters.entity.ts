const isValidDateString = (value: unknown) => {
  if (value === undefined || value === null || String(value).trim() === "") return true;
  return !Number.isNaN(Date.parse(String(value)));
};

const importFileStateAnalyticsFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "state",
        query: true,
        nullable: true,
        maxLength: 100,
        message: "State cannot exceed 100 characters",
        isHTML: true,
      },
      {
        name: "from",
        query: true,
        nullable: true,
        maxLength: 50,
        message: "Invalid from date",
        isHTML: true,
        customValidators: [isValidDateString],
      },
      {
        name: "to",
        query: true,
        nullable: true,
        maxLength: 50,
        message: "Invalid to date",
        isHTML: true,
        customValidators: [isValidDateString],
      },
    ],
    validations,
  );

  ExpressValidator.uuidValidator(
    [
      {
        name: "created_by",
        query: true,
        nullable: true,
        message: "Invalid created_by",
      },
    ],
    validations,
  );

  return validations;
};

export default importFileStateAnalyticsFiltersEntity;
