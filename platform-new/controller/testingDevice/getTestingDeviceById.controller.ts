const getTestingDeviceByIdController = ({ getTestingDeviceByIdUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    logger.info('GET /testing-devices/:id - getById', { id, requestId: res.locals.requestId });
    const item = await getTestingDeviceByIdUsecase(id);
    return ApiResponseHandler.success(res, item, 'Testing device fetched successfully');
  });
};

export default getTestingDeviceByIdController;

