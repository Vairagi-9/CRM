const deleteInvoiceController = ({
  deleteInvoiceUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) =>
  asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;
    const result = await deleteInvoiceUsecase(
      req.params.id,
      currentUser.id,
      currentUser.permissions ?? [],
      currentUser.role,
    );

    return ApiResponseHandler.success(
      res,
      result,
      "Invoice deleted successfully",
    );
  });

export default deleteInvoiceController;
