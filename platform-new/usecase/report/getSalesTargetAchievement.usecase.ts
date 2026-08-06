import { canAccessSalesTarget } from "./reportAccess.helpers";

const getSalesTargetAchievementUsecase = ({
  reportModel,
  AuthorizationError,
  NotFoundError,
}: any) => {
  return async (id: string, currentUser: any) => {
    const target = await reportModel.findSalesTargetById(id);
    if (!target) {
      throw new NotFoundError("Sales target");
    }

    if (!canAccessSalesTarget(currentUser, target)) {
      throw new AuthorizationError("You are not allowed to view this sales target");
    }

    const achievement = await reportModel.getSalesTargetAchievement(id);
    if (!achievement) {
      throw new NotFoundError("Sales target achievement");
    }

    return achievement;
  };
};

export default getSalesTargetAchievementUsecase;
