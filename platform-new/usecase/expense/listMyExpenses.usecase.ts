import { ensureExpenseModuleAccess } from "./helpers";

const listMyExpensesUsecase = ({
  expenseModel,
  getPaginationMeta,
  AuthorizationError,
}: any) => {
  return async (filters: any, userId: string, userRole: string, userPermissions: string[] = []) => {
    ensureExpenseModuleAccess(userRole, AuthorizationError);

    const hasReadOwnAccess = userPermissions.includes("*") || userPermissions.includes("expense:read:own");

    let scopedFilters;
    if (hasReadOwnAccess) {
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

export default listMyExpensesUsecase;
