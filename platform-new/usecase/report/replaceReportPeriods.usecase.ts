import { canUpdateCompanyReports } from "./reportAccess.helpers";

const sameDayOrBefore = (a: Date, b: Date) => a.getTime() <= b.getTime();

const replaceReportPeriodsUsecase = ({
  reportModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (id: string, payload: any, currentUser: any) => {
    if (!canUpdateCompanyReports(currentUser)) {
      throw new AuthorizationError("You are not allowed to update company report target periods");
    }

    const root = await reportModel.getRootTargetById(id);
    if (!root) {
      throw new NotFoundError("Report target");
    }

    const quarters = Array.isArray(payload.quarters) ? payload.quarters : [];
    const months = Array.isArray(payload.months) ? payload.months : [];

    if (quarters.length !== 4 || months.length !== 12) {
      throw new ValidationError("Exactly 4 quarters and 12 months are required");
    }

    const yearStart = new Date(root.start_date);
    const yearEnd = new Date(root.end_date);
    const quarterMap = new Map<number, any>();

    for (const quarter of quarters) {
      const start = new Date(quarter.start_date);
      const end = new Date(quarter.end_date);

      if (end < start) {
        throw new ValidationError(`Quarter ${quarter.quarter_number} end_date cannot be before start_date`);
      }

      if (!sameDayOrBefore(yearStart, start) || !sameDayOrBefore(end, yearEnd)) {
        throw new ValidationError(`Quarter ${quarter.quarter_number} dates must be within the year target range`);
      }

      quarterMap.set(Number(quarter.quarter_number), quarter);
    }

    const quarterTotal = quarters.reduce(
      (sum: number, quarter: any) => sum + Number(quarter.target_amount ?? 0),
      0,
    );

    if (Number(quarterTotal.toFixed(2)) !== Number(Number(root.target_amount).toFixed(2))) {
      throw new ValidationError("Sum of quarter targets must equal the year target amount");
    }

    const monthsByQuarter = new Map<number, any[]>();
    for (const month of months) {
      const quarter = quarterMap.get(Number(month.quarter_number));
      if (!quarter) {
        throw new ValidationError(`Month ${month.month_name} references an invalid quarter_number`);
      }

      const start = new Date(month.start_date);
      const end = new Date(month.end_date);
      const quarterStart = new Date(quarter.start_date);
      const quarterEnd = new Date(quarter.end_date);

      if (end < start) {
        throw new ValidationError(`Month ${month.month_name} end_date cannot be before start_date`);
      }

      if (!sameDayOrBefore(quarterStart, start) || !sameDayOrBefore(end, quarterEnd)) {
        throw new ValidationError(`Month ${month.month_name} dates must be within quarter ${quarter.quarter_number}`);
      }

      const existing = monthsByQuarter.get(Number(month.quarter_number)) ?? [];
      existing.push(month);
      monthsByQuarter.set(Number(month.quarter_number), existing);
    }

    for (const quarter of quarters) {
      const relatedMonths = monthsByQuarter.get(Number(quarter.quarter_number)) ?? [];
      if (relatedMonths.length !== 3) {
        throw new ValidationError(`Quarter ${quarter.quarter_number} must contain exactly 3 months`);
      }

      const monthTotal = relatedMonths.reduce(
        (sum: number, month: any) => sum + Number(month.target_amount ?? 0),
        0,
      );

      if (Number(monthTotal.toFixed(2)) !== Number(Number(quarter.target_amount).toFixed(2))) {
        throw new ValidationError(`Sum of month targets must equal quarter ${quarter.quarter_number} target amount`);
      }
    }

    const replaced = await reportModel.replacePeriods(id, payload, currentUser.id);
    if (!replaced) {
      throw new NotFoundError("Report target");
    }

    logger.info("Report target periods replaced", {
      reportTargetId: id,
      userId: currentUser.id,
    });

    return replaced;
  };
};

export default replaceReportPeriodsUsecase;
