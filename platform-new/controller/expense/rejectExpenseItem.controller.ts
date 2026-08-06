const rejectExpenseItemController = ({
  rejectExpenseItemUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const expense = await rejectExpenseItemUsecase(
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
      "Expense item rejected successfully",
    );
  });
};

export default rejectExpenseItemController;

