const createInvoiceController = ({
  createInvoiceUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const invoice = await createInvoiceUsecase(
      req.body,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    return ApiResponseHandler.created(
      res,
      invoice,
      "Invoice created successfully",
    );
  });
};

export default createInvoiceController;
