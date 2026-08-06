const assertQuarterRows = (quarters: unknown) => {
  if (!Array.isArray(quarters) || quarters.length !== 4) {
    throw new Error("quarters must contain exactly 4 rows");
  }

  const quarterNumbers = new Set<number>();

  quarters.forEach((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`quarters[${index}] must be an object`);
    }

    const candidate = entry as Record<string, unknown>;
    const quarterNumber = Number(candidate.quarter_number);
    const targetAmount = Number(candidate.target_amount);

    if (!Number.isInteger(quarterNumber) || quarterNumber < 1 || quarterNumber > 4) {
      throw new Error(`quarters[${index}].quarter_number must be between 1 and 4`);
    }

    if (quarterNumbers.has(quarterNumber)) {
      throw new Error("Duplicate quarter_number values are not allowed");
    }

    quarterNumbers.add(quarterNumber);

    if (!candidate.start_date || !candidate.end_date) {
      throw new Error(`quarters[${index}] must include start_date and end_date`);
    }

    if (!Number.isFinite(targetAmount) || targetAmount < 0) {
      throw new Error(`quarters[${index}].target_amount must be a non-negative number`);
    }
  });

  return true;
};

const assertMonthRows = (months: unknown) => {
  if (!Array.isArray(months) || months.length !== 12) {
    throw new Error("months must contain exactly 12 rows");
  }

  const monthNumbers = new Set<number>();

  months.forEach((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`months[${index}] must be an object`);
    }

    const candidate = entry as Record<string, unknown>;
    const monthNumber = Number(candidate.month_number);
    const quarterNumber = Number(candidate.quarter_number);
    const targetAmount = Number(candidate.target_amount);
    const monthName =
      typeof candidate.month_name === "string" ? candidate.month_name.trim() : "";

    if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
      throw new Error(`months[${index}].month_number must be between 1 and 12`);
    }

    if (monthNumbers.has(monthNumber)) {
      throw new Error("Duplicate month_number values are not allowed");
    }

    monthNumbers.add(monthNumber);

    if (!Number.isInteger(quarterNumber) || quarterNumber < 1 || quarterNumber > 4) {
      throw new Error(`months[${index}].quarter_number must be between 1 and 4`);
    }

    if (!monthName || monthName.length > 20) {
      throw new Error(`months[${index}].month_name must be between 1 and 20 characters`);
    }

    if (!candidate.start_date || !candidate.end_date) {
      throw new Error(`months[${index}] must include start_date and end_date`);
    }

    if (!Number.isFinite(targetAmount) || targetAmount < 0) {
      throw new Error(`months[${index}].target_amount must be a non-negative number`);
    }
  });

  return true;
};

const replaceReportPeriodsEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator(
    [
      {
        name: "quarters",
        mandatory: true,
        minLength: 4,
        maxLength: 4,
        message: "quarters must contain exactly 4 rows",
        customValidators: [assertQuarterRows],
      },
      {
        name: "months",
        mandatory: true,
        minLength: 12,
        maxLength: 12,
        message: "months must contain exactly 12 rows",
        customValidators: [assertMonthRows],
      },
    ],
    validations,
  );

  return validations;
};

export default replaceReportPeriodsEntity;
