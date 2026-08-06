const REPORT_YEAR_REGEX = /^\d{4}-\d{4}$/;

const createReportTargetEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "report_name",
        mandatory: true,
        minLength: 3,
        maxLength: 255,
        message: "report_name must be between 3 and 255 characters",
      },
      {
        name: "report_year",
        mandatory: true,
        minLength: 9,
        maxLength: 9,
        message: "report_year must be in YYYY-YYYY format",
        customValidators: [
          (value: string) => {
            if (!REPORT_YEAR_REGEX.test(value)) {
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
      { name: "start_date", mandatory: true, message: "Invalid start_date format" },
      { name: "end_date", mandatory: true, message: "Invalid end_date format" },
    ],
    validations,
  );

  ExpressValidator.floatValidator(
    [
      {
        name: "target_amount",
        mandatory: true,
        min: 0,
        message: "target_amount must be a non-negative number",
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "month_name",
        nullable: true,
        maxLength: 20,
        message: "month_name must be at most 20 characters",
      },
    ],
    validations,
  );

  return validations;
};

export default createReportTargetEntity;
