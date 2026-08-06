const createExpenseController = ({
  createExpenseUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    console.log("DEBUG createExpense req.body:", JSON.stringify(req.body ?? {}, null, 2));
    const expense = await createExpenseUsecase(req.body, user.id, user.role, user.department);
    return ApiResponseHandler.created(res, expense, "Expense created successfully");
  });
};

export default createExpenseController;
