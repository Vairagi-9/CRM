const REPORT_YEAR_REGEX = /^\d{4}-\d{4}$/;

const updateReportTargetEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "report_name",
        nullable: true,
        minLength: 3,
        maxLength: 255,
        message: "report_name must be between 3 and 255 characters",
      },
      {
        name: "report_year",
        nullable: true,
        minLength: 9,
        maxLength: 9,
        message: "report_year must be in YYYY-YYYY format",
        customValidators: [
          (value: string) => {
            if (value && !REPORT_YEAR_REGEX.test(value)) {
              throw new Error("report_year must be in YYYY-YYYY format");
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
      { name: "start_date", nullable: true, message: "Invalid start_date format" },
      { name: "end_date", nullable: true, message: "Invalid end_date format" },
    ],
    validations,
  );

  ExpressValidator.floatValidator(
    [
      {
        name: "target_amount",
        nullable: true,
        min: 0,
        message: "target_amount must be a non-negative number",
      },
    ],
    validations,
  );

  ExpressValidator.booleanValidator(
    [
      {
        name: "is_active",
        nullable: true,
        message: "is_active must be a boolean",
      },
    ],
    validations,
  );

  return validations;
};

export default updateReportTargetEntity;
