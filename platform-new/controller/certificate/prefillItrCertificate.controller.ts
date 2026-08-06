const prefillItrCertificateController = ({
  prefillItrCertificateUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const data = await prefillItrCertificateUsecase(
      req.params.projectId,
      req.query.order_id as string | undefined,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    return ApiResponseHandler.success(
      res,
      data,
      "ITR certificate prefill generated successfully",
    );
  });
};

export default prefillItrCertificateController;
