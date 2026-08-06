import {
  canDeleteTeamSalesTargets,
  canUpdateCompanyReports,
} from "./reportAccess.helpers";

const deleteSalesTargetUsecase = ({
  reportModel,
  AuthorizationError,
  NotFoundError,
  logger,
}: any) => {
  return async (id: string, currentUser: any) => {
    const existing = await reportModel.findSalesTargetById(id);
    if (!existing) {
      throw new NotFoundError("Sales target");
    }

    const canDeleteCompany = canUpdateCompanyReports(currentUser);
    const canDeleteTeam =
      canDeleteTeamSalesTargets(currentUser) &&
      existing.assigned_by_user_id === currentUser.id;

    if (!canDeleteCompany && !canDeleteTeam) {
      throw new AuthorizationError("You are not allowed to delete this sales target");
    }

    const deleted = await reportModel.deleteSalesTarget(id);
    if (!deleted) {
      throw new NotFoundError("Sales target");
    }

    logger.info("Sales target deleted", {
      reportTargetId: id,
      userId: currentUser.id,
    });

    return { id, deleted: true };
  };
};

export default deleteSalesTargetUsecase;
