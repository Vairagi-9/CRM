const addExpenseItemController = ({
  addExpenseItemUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    console.log("DEBUG addExpenseItem req.body:", JSON.stringify(req.body ?? {}, null, 2));
    const expense = await addExpenseItemUsecase(
      req.params.id,
      req.body,
      user.id,
      user.role,
      user.permissions,
      user.department,
    );

    return ApiResponseHandler.success(
      res,
      expense,
      "Expense item added successfully",
    );
  });
};

export default addExpenseItemController;
