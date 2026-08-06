const updateTestingDeviceController = ({ updateTestingDeviceUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    logger.info('PUT /testing-devices/:id - update', { id, requestId: res.locals.requestId });
    const item = await updateTestingDeviceUsecase(id, req.body, user?.id);
    return ApiResponseHandler.success(res, item, 'Testing device updated successfully');
  });
};

export default updateTestingDeviceController;

