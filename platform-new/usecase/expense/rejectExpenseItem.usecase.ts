import { assertUuid, ensureExpenseModuleAccess, canReviewExpenses } from "./helpers";

const rejectExpenseItemUsecase = ({
  expenseModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
}: any) => {
  return async (
    expenseIdParam: string,
    itemIdParam: string,
    payload: any,
    userId: string,
    userRole: string,
    userPermissions: string[] = [],
  ) => {
    ensureExpenseModuleAccess(userRole, AuthorizationError);

    if (!canReviewExpenses(userRole, userPermissions)) {
      throw new AuthorizationError(
        "You are not allowed to reject expense items",
      );
    }

    const expenseId = assertUuid(expenseIdParam, "expense id", ValidationError);
    const itemId = assertUuid(itemIdParam, "item id", ValidationError);

    const expense = await expenseModel.findById(expenseId);
    if (!expense) {
      throw new NotFoundError("Expense");
    }

    if (expense.status === "draft") {
      throw new ValidationError("Submit expense before review");
    }

    const reason =
      typeof payload.rejection_reason === "string"
        ? payload.rejection_reason.trim()
        : "";
    if (!reason) {
      throw new ValidationError("rejection_reason is required");
    }

    const updated = await expenseModel.setItemDecision(expenseId, itemId, {
      status: "rejected",
      rejection_reason: reason,
      approved_by: userId,
    });

    if (!updated) {
      throw new NotFoundError("Expense item");
    }

    try {
      const finalized = await expenseModel.finalize(expenseId, {
        approved_by: userId,
        rejection_reason: reason,
      });
      if (finalized) return finalized;
    } catch (error: any) {
      if (
        error?.code !== "EXPENSE_ITEMS_PENDING" &&
        error?.code !== "EXPENSE_NO_ITEMS"
      ) {
        throw error;
      }
    }

    return updated;
  };
};

export default rejectExpenseItemUsecase;
