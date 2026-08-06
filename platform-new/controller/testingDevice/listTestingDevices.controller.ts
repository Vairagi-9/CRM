const listTestingDevicesController = ({ listTestingDevicesUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('GET /testing-devices - list', { requestId: res.locals.requestId });
    const { items, pagination } = await listTestingDevicesUsecase(req.query);
    return ApiResponseHandler.success(res, items, 'Testing devices fetched successfully', { pagination });
  });
};

export default listTestingDevicesController;

