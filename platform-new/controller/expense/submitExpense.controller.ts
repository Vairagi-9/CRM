const submitExpenseController = ({
  submitExpenseUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const expense = await submitExpenseUsecase(
      req.params.id,
      user.id,
      user.role,
      user.permissions,
    );

    return ApiResponseHandler.success(
      res,
      expense,
      "Expense submitted successfully",
    );
  });
};

export default submitExpenseController;

