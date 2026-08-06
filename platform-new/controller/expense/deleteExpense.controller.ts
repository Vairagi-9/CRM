const deleteExpenseController = ({
  deleteExpenseUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const deleted = await deleteExpenseUsecase(
      req.params.id,
      user.id,
      user.role,
      user.permissions,
    );

    return ApiResponseHandler.success(
      res,
      { deleted },
      "Expense deleted successfully",
    );
  });
};

export default deleteExpenseController;

