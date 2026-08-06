import { canAccessSalesTarget } from "./reportAccess.helpers";

const getSalesTargetInvoicesUsecase = ({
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
      throw new AuthorizationError("You are not allowed to view this sales target invoices list");
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;

    const result = await reportModel.getSalesTargetInvoices(id, {
      page,
      limit,
    });
    if (result === null) {
      throw new NotFoundError("Sales target invoices");
    }

    return {
      target,
      invoices: result.invoices,
      pagination: getPaginationMeta(result.total, { page, limit }),
    };
  };
};

export default getSalesTargetInvoicesUsecase;
