const createTestingDeviceController = ({ createTestingDeviceUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    logger.info('POST /testing-devices - create', { requestId: res.locals.requestId });
    const item = await createTestingDeviceUsecase(req.body, user?.id);
    return ApiResponseHandler.created(res, item, 'Testing device created successfully');
  });
};

export default createTestingDeviceController;

