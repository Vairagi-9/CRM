import type { OrderFilters, OrderSummary } from "../../types";

interface GetOrderSummaryDependencies {
  orderModel: {
    getSummary: (filters: OrderFilters) => Promise<OrderSummary>;
  };
  AuthorizationError: new (message?: string) => Error;
  logger: {
    warn: (message: string, meta?: Record<string, unknown>) => void;
    info?: (message: string, meta?: Record<string, unknown>) => void;
  };
}

const getOrderSummaryUsecase = ({ orderModel, AuthorizationError, logger }: GetOrderSummaryDependencies) => {
  return async (filters: OrderFilters, userId: string, userPermissions: string[] = []) => {
    const canReadAll =
      userPermissions.includes("*") ||
      userPermissions.includes("order:read");
    const canReadOwn = userPermissions.includes("order:read:own");

    if (!canReadAll && !canReadOwn) {
      logger.warn("Unauthorized order summary attempt", { userId });
      throw new AuthorizationError("You do not have permission to view order summary.");
    }

    const scopedFilters = { ...filters };
    if (!canReadAll && canReadOwn) {
      scopedFilters.own_user_id = userId;
    }

    return orderModel.getSummary(scopedFilters);
  };
};

export default getOrderSummaryUsecase;
