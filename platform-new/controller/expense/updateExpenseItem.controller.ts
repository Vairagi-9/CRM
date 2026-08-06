const updateExpenseItemController = ({
  updateExpenseItemUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const expense = await updateExpenseItemUsecase(
      req.params.id,
      req.params.itemId,
      req.body,
      user.id,
      user.role,
      user.permissions,
      user.department,
    );

    return ApiResponseHandler.success(
      res,
      expense,
      "Expense item updated successfully",
    );
  });
};

export default updateExpenseItemController;
