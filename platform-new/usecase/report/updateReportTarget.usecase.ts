import { canUpdateCompanyReports } from "./reportAccess.helpers";

const updateReportTargetUsecase = ({
  reportModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  ConflictError,
  logger,
}: any) => {
  return async (id: string, payload: any, currentUser: any) => {
    if (!canUpdateCompanyReports(currentUser)) {
      throw new AuthorizationError("You are not allowed to update company report targets");
    }

    const existing = await reportModel.getTargetTree(id);
    if (!existing) {
      throw new NotFoundError("Report target");
    }

    const nextStartDate = payload.start_date ?? existing.start_date;
    const nextEndDate = payload.end_date ?? existing.end_date;
    const startDate = new Date(nextStartDate);
    const endDate = new Date(nextEndDate);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new ValidationError("Invalid target date range");
    }

    if (endDate < startDate) {
      throw new ValidationError("end_date cannot be before start_date");
    }

    if (payload.target_amount !== undefined && Array.isArray(existing.quarters) && existing.quarters.length > 0) {
      const quarterTotal = existing.quarters.reduce(
        (sum: number, quarter: any) => sum + Number(quarter.target_amount ?? 0),
        0,
      );

      if (Number(payload.target_amount) !== Number(quarterTotal.toFixed(2))) {
        throw new ValidationError(
          "target_amount must match the current total of all quarter targets. Update periods first or provide a matching target.",
        );
      }
    }

    try {
      const updated = await reportModel.updateTarget(id, payload);
      if (!updated) {
        throw new NotFoundError("Report target");
      }

      logger.info("Report target updated", { reportTargetId: id });
      return updated;
    } catch (error: any) {
      if (error?.code === "23505") {
        throw new ConflictError("A report target already exists for this report_name and report_year");
      }
      throw error;
    }
  };
};

export default updateReportTargetUsecase;
