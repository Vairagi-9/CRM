import {
  assertUuid,
  ensureExpenseModuleAccess,
  ensureDraftStatus,
  isAdminExpenseUser,
  ensureOwnerOrAdmin,
} from "./helpers";

const deleteExpenseItemUsecase = ({
  expenseModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
}: any) => {
  return async (
    expenseIdParam: string,
    itemIdParam: string,
    userId: string,
    userRole: string,
    userPermissions: string[] = [],
  ) => {
    ensureExpenseModuleAccess(userRole, AuthorizationError);

    const expenseId = assertUuid(expenseIdParam, "expense id", ValidationError);
    const itemId = assertUuid(itemIdParam, "item id", ValidationError);

    const expense = await expenseModel.findById(expenseId);
    if (!expense) {
      throw new NotFoundError("Expense");
    }

    const expenseItems = Array.isArray(expense.items) ? expense.items : [];
    const existingItem = expenseItems.find(
      (item: any) => String(item?.id) === String(itemId),
    );
    if (!existingItem) {
      throw new NotFoundError("Expense item");
    }

    if (
      ["approved", "rejected"].includes(String(existingItem.status).toLowerCase())
    ) {
      throw new ValidationError("Reviewed items cannot be deleted");
    }

    ensureOwnerOrAdmin(
      expense,
      userId,
      userRole,
      userPermissions,
      AuthorizationError,
    );

    const isAdmin = isAdminExpenseUser(userRole, userPermissions);
    if (!isAdmin) {
      if (String(existingItem.status).toLowerCase() !== "pending") {
        throw new ValidationError("Only pending expense items can be deleted");
      }
    }

    const deleted = await expenseModel.deleteItem(expenseId, itemId);
    if (!deleted) {
      throw new NotFoundError("Expense item");
    }

    return { id: itemId };
  };
};

export default deleteExpenseItemUsecase;
