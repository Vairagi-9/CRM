import { canReadAllExpenses, ensureExpenseModuleAccess } from "./helpers";

const listExpensesUsecase = ({
  expenseModel,
  getPaginationMeta,
  AuthorizationError,
}: any) => {
  const hasReadAllAccess = (
    userPermissions: string[] = [],
  ) => {
    return canReadAllExpenses(userPermissions);
  };

  const hasReadOwnAccess = (userPermissions: string[] = []) =>
    userPermissions.includes("*") || userPermissions.includes("expense:read:own");

  return async (
    filters: any,
    userId: string,
    userRole: string,
    userPermissions: string[] = [],
  ) => {
    ensureExpenseModuleAccess(userRole, AuthorizationError);

    const hasGlobalAccess = userPermissions.includes("*") || userRole === "super_admin";
    const canReadAll = hasReadAllAccess(userPermissions);
    const canReadOwn = canReadAll || hasReadOwnAccess(userPermissions);

    if (!canReadOwn) {
      throw new AuthorizationError("You are not allowed to list expenses");
    }

    let scopedFilters;
    if (hasGlobalAccess || canReadAll) {
      scopedFilters = {
        ...filters,
        current_user_id: userId,
      };
    } else if (canReadOwn) {
      scopedFilters = {
        ...filters,
        team_access_user_id: userId,
      };
    } else {
      scopedFilters = {
        ...filters,
        created_by: userId,
      };
    }

    const { expenses, total } = await expenseModel.findAll(scopedFilters);

    const page = Math.max(1, parseInt(String(scopedFilters.page ?? 1), 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(String(scopedFilters.limit ?? 10), 10) || 10),
    );
    const sortBy = typeof scopedFilters.sortBy === "string" ? scopedFilters.sortBy : "created_at";
    const sortOrder = scopedFilters.sortOrder === "asc" ? "asc" : "desc";
    const safeTotalPages = Math.max(1, Math.ceil(Number(total ?? 0) / limit));

    const pagination = getPaginationMeta(total, {
      page,
      limit,
      sortBy,
      sortOrder,
    });

    return {
      expenses,
      pagination: {
        ...pagination,
        totalPages: safeTotalPages,
        hasNext: page < safeTotalPages,
        hasPrev: page > 1,
      },
    };
  };
};

export default listExpensesUsecase;
