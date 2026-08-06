import {
  assertUuid,
  ensureExpenseModuleAccess,
  ensureDraftStatus,
  ensureOwnerOrAdmin,
} from "./helpers";

const submitExpenseUsecase = ({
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
    ensureDraftStatus(existing, ValidationError);

    try {
      const submitted = await expenseModel.submit(expenseId, userId);
      if (!submitted) {
        throw new ValidationError("Expense can only be submitted from draft");
      }
      return submitted;
    } catch (error: any) {
      if (error?.code === "EXPENSE_NO_ITEMS") {
        throw new ValidationError(error.message);
      }
      throw error;
    }
  };
};

export default submitExpenseUsecase;
