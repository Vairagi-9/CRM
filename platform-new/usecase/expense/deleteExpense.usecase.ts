import {
  assertUuid,
  ensureExpenseModuleAccess,
  ensureDraftStatus,
  isAdminExpenseUser,
  ensureOwnerOrAdmin,
} from "./helpers";

const deleteExpenseUsecase = ({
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
    const existing = await expenseModel.findById(expenseId);
    if (!existing) {
      throw new NotFoundError("Expense");
    }

    ensureOwnerOrAdmin(
      existing,
      userId,
      userRole,
      userPermissions,
      AuthorizationError,
    );

    const isAdmin = isAdminExpenseUser(userRole, userPermissions);
    if (!isAdmin) {
      ensureDraftStatus(existing, ValidationError);
    }

    return expenseModel.deleteById(expenseId);
  };
};

export default deleteExpenseUsecase;
