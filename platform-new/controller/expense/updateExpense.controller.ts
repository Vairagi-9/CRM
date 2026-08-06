const updateExpenseController = ({
  updateExpenseUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    console.log("DEBUG updateExpense req.body:", JSON.stringify(req.body ?? {}, null, 2));
    const expense = await updateExpenseUsecase(
      req.params.id,
      req.body,
      user.id,
      user.role,
      user.permissions,
    );

    return ApiResponseHandler.success(
      res,
      expense,
      "Expense updated successfully",
    );
  });
};

export default updateExpenseController;
