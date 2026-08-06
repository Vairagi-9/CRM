const createReportTargetUsecase = ({
  reportModel,
  AuthorizationError,
  ValidationError,
  ConflictError,
  logger,
}: any) => {
  return async (payload: any, currentUser: any) => {
    const permissions = Array.isArray(currentUser?.permissions)
      ? currentUser.permissions
      : [];
    const canCreateCompanyTarget =
      currentUser?.role === "super_admin" ||
      permissions.includes("*") ||
      permissions.includes("report:create:company");

    if (!canCreateCompanyTarget) {
      throw new AuthorizationError("You are not allowed to create company report targets");
    }

    const startDate = new Date(payload.start_date);
    const endDate = new Date(payload.end_date);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new ValidationError("Invalid target date range");
    }

    if (endDate < startDate) {
      throw new ValidationError("end_date cannot be before start_date");
    }

    try {
      const target = await reportModel.createTarget({
        report_name: payload.report_name,
        report_year: payload.report_year,
        start_date: payload.start_date,
        end_date: payload.end_date,
        target_amount: payload.target_amount,
        is_active: payload.is_active ?? true,
        created_by: currentUser.id,
      });

      logger.info("Report target created successfully", {
        reportTargetId: target.id,
        userId: currentUser.id,
      });

      return target;
    } catch (error: any) {
      if (error?.code === "23505") {
        throw new ConflictError("A report target already exists for this report_name and report_year");
      }
      throw error;
    }
  };
};

export default createReportTargetUsecase;
