const prefillLicenceKeyCertificateController = ({
  prefillLicenceKeyCertificateUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const data = await prefillLicenceKeyCertificateUsecase(
      req.params.projectId,
      req.query.order_id,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    return ApiResponseHandler.success(
      res,
      data,
      "Licence key certificate prefill generated successfully",
    );
  });
};

export default prefillLicenceKeyCertificateController;
