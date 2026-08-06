const getExpenseByIdController = ({
  getExpenseByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const expense = await getExpenseByIdUsecase(
      req.params.id,
      user.id,
      user.role,
      user.permissions,
    );

    return ApiResponseHandler.success(
      res,
      expense,
      "Expense fetched successfully",
    );
  });
};

export default getExpenseByIdController;

