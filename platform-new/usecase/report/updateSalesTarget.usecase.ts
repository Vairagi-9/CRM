import {
  canUpdateCompanyReports,
  canUpdateTeamSalesTargets,
} from "./reportAccess.helpers";

const updateSalesTargetUsecase = ({
  reportModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  ConflictError,
  logger,
}: any) => {
  const assertChildCanFitParent = async ({
    existing,
    nextTargetAmount,
  }: {
    existing: any;
    nextTargetAmount: number;
  }) => {
    if (!existing.parent_id) return;
    const parentTarget = await reportModel.findSalesTargetById(existing.parent_id);
    if (!parentTarget) return;

    const siblingsTotal = await reportModel.getDirectChildrenTargetAmountTotal(
      parentTarget.id,
      existing.id,
    );
    const projectedTotal = Number((siblingsTotal + Number(nextTargetAmount ?? 0)).toFixed(2));
    const parentAmount = Number(parentTarget.target_amount ?? 0);

    if (projectedTotal > Number(parentAmount.toFixed(2))) {
      throw new ValidationError(
        `Cumulative ${String(parentTarget.period_type ?? "parent")} child targets cannot exceed the parent target amount. Please update the parent target first.`,
      );
    }
  };

  const assertParentCanCoverChildren = async ({
    targetId,
    nextTargetAmount,
  }: {
    targetId: string;
    nextTargetAmount: number;
  }) => {
    const childrenTotal = await reportModel.getDirectChildrenTargetAmountTotal(targetId);
    if (Number(childrenTotal.toFixed(2)) > Number(Number(nextTargetAmount ?? 0).toFixed(2))) {
      throw new ValidationError(
        "Target amount cannot be less than the cumulative target amount of child targets.",
      );
    }
  };

  return async (id: string, payload: any, currentUser: any) => {
    const existing = await reportModel.findSalesTargetById(id);
    if (!existing) {
      throw new NotFoundError("Sales target");
    }

    const canUpdateCompany = canUpdateCompanyReports(currentUser);
    const canUpdateTeam =
      canUpdateTeamSalesTargets(currentUser) &&
      existing.assigned_by_user_id === currentUser.id;

    if (!canUpdateCompany && !canUpdateTeam) {
      throw new AuthorizationError("You are not allowed to update this sales target");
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

    const nextTargetAmount =
      payload.target_amount !== undefined
        ? Number(payload.target_amount)
        : Number(existing.target_amount ?? 0);

    if (!Number.isFinite(nextTargetAmount) || nextTargetAmount < 0) {
      throw new ValidationError("target_amount must be a non-negative number");
    }

    await assertChildCanFitParent({
      existing,
      nextTargetAmount,
    });

    await assertParentCanCoverChildren({
      targetId: existing.id,
      nextTargetAmount,
    });

    try {
      const updated = await reportModel.updateSalesTarget(id, payload);
      if (!updated) {
        throw new NotFoundError("Sales target");
      }

      logger.info("Sales target updated", {
        reportTargetId: id,
        userId: currentUser.id,
      });

      return updated;
    } catch (error: any) {
      if (error?.code === "23505") {
        throw new ConflictError("A sales target already exists for this user and period");
      }
      throw error;
    }
  };
};

export default updateSalesTargetUsecase;
