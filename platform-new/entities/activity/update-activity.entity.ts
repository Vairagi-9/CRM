const updateActivityEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "activityId",
        mandatory: true,
        message: "Invalid activity ID format",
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
        nullable: true,
        minLength: 1,
        maxLength: 255,
        message: "Name must be between 1 and 255 characters",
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
      {
        name: "expected_end_date",
        nullable: true,
        message: "Invalid expected end date format",
        customValidators: [
          (value: string, { req }: any) => {
            if (
              req.body.expected_start_date &&
              new Date(value) < new Date(req.body.expected_start_date)
            ) {
              throw new Error("Expected end date cannot be before start date");
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );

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
              if (!url || typeof url !== "string") {
                throw new Error("File URL is required");
              }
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
              if (!name || typeof name !== "string") {
                throw new Error("File name is required");
              }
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

export default updateActivityEntity;
