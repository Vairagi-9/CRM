const prefillInvoiceController = ({
  prefillInvoiceUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const invoice = await prefillInvoiceUsecase(
      req.body,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    return ApiResponseHandler.success(
      res,
      invoice,
      "Invoice prefill generated successfully",
    );
  });
};

export default prefillInvoiceController;
