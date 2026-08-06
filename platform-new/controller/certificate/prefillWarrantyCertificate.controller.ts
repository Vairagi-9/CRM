const prefillWarrantyCertificateController = ({
  prefillWarrantyCertificateUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const data = await prefillWarrantyCertificateUsecase(
      req.params.projectId,
      req.query.order_id,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    return ApiResponseHandler.success(
      res,
      data,
      "Warranty certificate prefill generated successfully",
    );
  });
};

export default prefillWarrantyCertificateController;
