const getDashboardSummaryEntityFactory = (ExpressValidator: any) => {
  const validations: any[] = [];

  const isValidDateRange = (_value: unknown, { req }: { req: { query: Record<string, string | undefined> } }) => {
    const dateFrom = req.query.date_from;
    const dateTo = req.query.date_to;

    if (!dateFrom || !dateTo) {
      return true;
    }

    const from = new Date(dateFrom);
    const to = new Date(dateTo);

    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      return true;
    }

    return from.getTime() <= to.getTime();
  };

  ExpressValidator.uuidValidator(
    [
      {
        name: "project_id",
        query: true,
        nullable: true,
        message: "Invalid project ID format",
      },
      {
        name: "report_target_id",
        query: true,
        nullable: true,
        message: "Invalid report target ID format",
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      {
        name: "date_from",
        query: true,
        nullable: true,
        message: "Invalid from date format",
      },
      {
        name: "date_to",
        query: true,
        nullable: true,
        message: "Invalid to date format",
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "date_to",
        query: true,
        nullable: true,
        message: "date_to must be greater than or equal to date_from",
        customValidators: [isValidDateRange],
      },
    ],
    validations,
  );

  return validations;
};

export default getDashboardSummaryEntityFactory;
