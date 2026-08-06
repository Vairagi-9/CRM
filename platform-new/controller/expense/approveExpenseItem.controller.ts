const approveExpenseItemController = ({
  approveExpenseItemUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const expense = await approveExpenseItemUsecase(
      req.params.id,
      req.params.itemId,
      req.body,
      user.id,
      user.role,
      user.permissions,
    );

    return ApiResponseHandler.success(
      res,
      expense,
      "Expense item approved successfully",
    );
  });
};

export default approveExpenseItemController;

