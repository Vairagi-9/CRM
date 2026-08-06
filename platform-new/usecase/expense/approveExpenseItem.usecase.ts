import { assertUuid, ensureExpenseModuleAccess, canReviewExpenses, isAdminExpenseUser } from "./helpers";

const approveExpenseItemUsecase = ({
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
        "You are not allowed to approve expense items",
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

    if (expense.created_by === userId && !isAdminExpenseUser(userRole, userPermissions)) {
      throw new AuthorizationError("You cannot approve your own expense");
    }

    const approvedAmount =
      payload.approved_amount === undefined
        ? undefined
        : Number(payload.approved_amount);

    if (
      approvedAmount !== undefined &&
      (Number.isNaN(approvedAmount) || approvedAmount < 0)
    ) {
      throw new ValidationError("approved_amount must be 0 or greater");
    }

    const updated = await expenseModel.setItemDecision(expenseId, itemId, {
      status: "approved",
      approved_amount: approvedAmount,
      approved_by: userId,
    });

    if (!updated) {
      throw new NotFoundError("Expense item");
    }

    try {
      const finalized = await expenseModel.finalize(expenseId, {
        approved_by: userId,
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

export default approveExpenseItemUsecase;
