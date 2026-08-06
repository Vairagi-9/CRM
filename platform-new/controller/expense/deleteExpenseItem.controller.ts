const deleteExpenseItemController = ({
  deleteExpenseItemUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const result = await deleteExpenseItemUsecase(
      req.params.id,
      req.params.itemId,
      user.id,
      user.role,
      user.permissions,
    );

    return ApiResponseHandler.success(
      res,
      result,
      "Expense item deleted successfully",
    );
  });
};

export default deleteExpenseItemController;

