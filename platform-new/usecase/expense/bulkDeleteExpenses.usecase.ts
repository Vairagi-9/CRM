import {
  ensureExpenseModuleAccess,
  ensureOwnerOrAdmin,
  isAdminExpenseUser,
} from "./helpers";

const bulkDeleteExpensesUsecase = ({
  expenseModel,
  AuthorizationError,
}: any) => {
  return async (
    ids: string[],
    userId: string,
    userRole: string,
    userPermissions: string[] = [],
  ) => {
    ensureExpenseModuleAccess(userRole, AuthorizationError);

    if (!isAdminExpenseUser(userRole, userPermissions)) {
      throw new AuthorizationError(
        "You are not allowed to bulk delete expenses",
      );
    }

    const uniqueIds = Array.from(
      new Set((Array.isArray(ids) ? ids : []).map((id) => String(id).trim()).filter(Boolean)),
    );

    const deletableIds: string[] = [];
    const failed: Array<{ id: string; reason: string }> = [];

    for (const id of uniqueIds) {
      const expense = await expenseModel.findById(id);

      if (!expense) {
        failed.push({ id, reason: "Expense not found" });
        continue;
      }

      try {
        ensureOwnerOrAdmin(
          expense,
          userId,
          userRole,
          userPermissions,
          AuthorizationError,
        );
        deletableIds.push(id);
      } catch (error: any) {
        failed.push({
          id,
          reason:
            error instanceof AuthorizationError
              ? error.message
              : "You are not allowed to delete this expense",
        });
      }
    }

    const deletedIds = await expenseModel.bulkDeleteByIds(deletableIds);
    const deletedSet = new Set(deletedIds);
    const missingAfterDelete = deletableIds
      .filter((id) => !deletedSet.has(id))
      .map((id) => ({ id, reason: "Expense not found" }));

    return {
      deleted: deletedIds.length,
      deletedIds,
      failed: [...failed, ...missingAfterDelete],
    };
  };
};

export default bulkDeleteExpensesUsecase;
