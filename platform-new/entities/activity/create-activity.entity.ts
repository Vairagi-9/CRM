const createActivityEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "projectId",
        mandatory: true,
        message: "Invalid project ID format",
        location: "params",
        param: true,
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "name",
        mandatory: true,
        minLength: 3,
        maxLength: 255,
        message: "Name must be between 3 and 255 characters",
        isHTML: true,
      },
      {
        name: "description",
        nullable: true,
        maxLength: 50000,
        message: "Description cannot exceed 50000 characters",
        isHTML: true,
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      {
        name: "expected_start_date",
        nullable: true,
        message: "Invalid expected start date format",
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      {
        name: "expected_end_date",
        nullable: true,
        message: "Invalid expected end date format",
        customValidators: [
          (value: string, { req }: any) => {
            if (!value || !req.body.expected_start_date) return true;
            const startDate = new Date(req.body.expected_start_date);
            const endDate = new Date(value);
            if (endDate < startDate) {
              throw new Error("Expected end date cannot be before start date");
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );

  // Files validation
  ExpressValidator.arrayValidator(
    [
      {
        name: "files",
        nullable: true,
        message: "Files must be an array",
        itemValidators: [
          {
            field: "url",
            validator: (url: string) => {
              if (!url || typeof url !== "string")
                throw new Error("File URL is required");
              try {
                new URL(url);
                return true;
              } catch {
                throw new Error("File URL must be valid");
              }
            },
          },
          {
            field: "name",
            validator: (name: string) => {
              if (!name || typeof name !== "string")
                throw new Error("File name is required");
              return true;
            },
          },
        ],
      },
    ],
    validations,
  );

  return validations;
};

export default createActivityEntity;
