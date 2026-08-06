const updateInvoiceController = ({
  updateInvoiceUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const invoice = await updateInvoiceUsecase(
      req.params.id,
      req.body,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    return ApiResponseHandler.success(
      res,
      invoice,
      "Invoice updated successfully",
    );
  });
};

export default updateInvoiceController;
