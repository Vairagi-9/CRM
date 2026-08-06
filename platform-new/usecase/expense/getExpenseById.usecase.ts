import {
  assertUuid,
  canReadAllExpenses,
  ensureExpenseModuleAccess,
  ensureOwnerOrAdmin,
} from "./helpers";

const getExpenseByIdUsecase = ({
  expenseModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
}: any) => {
  return async (
    id: string,
    userId: string,
    userRole: string,
    userPermissions: string[] = [],
  ) => {
    ensureExpenseModuleAccess(userRole, AuthorizationError);

    const expenseId = assertUuid(id, "id", ValidationError);
    const expense = await expenseModel.findById(expenseId);

    if (!expense) {
      throw new NotFoundError("Expense");
    }

    if (!canReadAllExpenses(userPermissions)) {
      let canAccess = false;
      const isOwner = String(expense.created_by) === String(userId);
      const hasGlobalAccess = userPermissions.includes("*") || userRole === "super_admin";

      if (isOwner || hasGlobalAccess) {
        canAccess = true;
      } else {
        const isManager = await expenseModel.isUserInManagerChain(userId, expense.created_by);
        if (isManager) {
          canAccess = true;
        }
      }

      if (!canAccess) {
        ensureOwnerOrAdmin(
          expense,
          userId,
          userRole,
          userPermissions,
          AuthorizationError,
        );
      }
    }

    return expense;
  };
};

export default getExpenseByIdUsecase;
