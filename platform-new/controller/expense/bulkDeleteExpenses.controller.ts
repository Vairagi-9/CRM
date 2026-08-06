const bulkDeleteExpensesController = ({
  bulkDeleteExpensesUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const result = await bulkDeleteExpensesUsecase(
      req.body.ids,
      user.id,
      user.role,
      user.permissions,
    );

    return ApiResponseHandler.success(
      res,
      result,
      `Bulk delete completed: ${result.deleted} deleted, ${result.failed.length} failed`,
    );
  });
};

export default bulkDeleteExpensesController;
