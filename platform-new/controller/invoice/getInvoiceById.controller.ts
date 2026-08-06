const getInvoiceByIdController = ({
  getInvoiceByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const invoice = await getInvoiceByIdUsecase(
      req.params.id,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    return ApiResponseHandler.success(
      res,
      invoice,
      "Invoice fetched successfully",
    );
  });
};

export default getInvoiceByIdController;
