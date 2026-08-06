import { canAccessSalesTarget } from "./reportAccess.helpers";

const getSalesTargetOrdersUsecase = ({
  reportModel,
  getPaginationMeta,
  AuthorizationError,
  NotFoundError,
}: any) => {
  return async (
    id: string,
    filters: {
      page?: number;
      limit?: number;
    },
    currentUser: any,
  ) => {
    const target = await reportModel.findSalesTargetById(id);
    if (!target) {
      throw new NotFoundError("Sales target");
    }

    if (!canAccessSalesTarget(currentUser, target)) {
      throw new AuthorizationError("You are not allowed to view this sales target orders list");
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;

    const result = await reportModel.getSalesTargetOrders(id, {
      page,
      limit,
    });
    if (result === null) {
      throw new NotFoundError("Sales target orders");
    }

    return {
      target,
      orders: result.orders,
      pagination: getPaginationMeta(result.total, { page, limit }),
    };
  };
};

export default getSalesTargetOrdersUsecase;
