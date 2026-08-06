import { UUID_V1_TO_V8_REGEX } from "../validator/express-validator-wrapper";

const REPORT_YEAR_REGEX = /^\d{4}-\d{4}$/;
const ALLOWED_PERIOD_TYPES = ["year", "quarter", "month", "week"];

const createSalesTargetEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      { name: "assigned_to_user_id", mandatory: false, nullable: true, message: "assigned_to_user_id must be a valid UUID" },
      { name: "parent_id", mandatory: false, nullable: true, message: "parent_id must be a valid UUID" },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "assigned_to_user_ids",
        mandatory: false,
        nullable: true,
        minLength: 1,
        message: "assigned_to_user_ids must be a non-empty array of valid UUIDs",
        customValidators: [
          (value: unknown) => {
            if (!Array.isArray(value)) return false;
            return value.every((item) => UUID_V1_TO_V8_REGEX.test(String(item)));
          },
        ],
      },
    ],
    validations,
  );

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
            if (!REPORT_YEAR_REGEX.test(value)) return false;
            return true;
          },
        ],
      },
      {
        name: "period_type",
        mandatory: true,
        message: "period_type must be one of year, quarter, month, or week",
        customValidators: [
          (value: string) => {
            if (!ALLOWED_PERIOD_TYPES.includes(String(value ?? "").toLowerCase())) return false;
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

  ExpressValidator.numberValidator(
    [
      {
        name: "quarter_number",
        nullable: true,
        min: 1,
        max: 4,
        message: "quarter_number must be between 1 and 4",
      },
      {
        name: "month_number",
        nullable: true,
        min: 1,
        max: 12,
        message: "month_number must be between 1 and 12",
      },
      {
        name: "week_number",
        nullable: true,
        min: 1,
        max: 53,
        message: "week_number must be between 1 and 53",
      },
    ],
    validations,
  );

  ExpressValidator.booleanValidator(
    [
      { name: "is_active", nullable: true, message: "is_active must be a boolean" },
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

export default createSalesTargetEntity;
