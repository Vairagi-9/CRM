const listInventoryByProjectController = ({ listInventoryByProjectUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { projectId } = req.params;
    logger.info('GET /inventory/project/:projectId - list', { projectId, requestId: res.locals.requestId });
    const { items, pagination } = await listInventoryByProjectUsecase(projectId, req.query);
    return ApiResponseHandler.success(
      res,
      items,
      'Project inventory fetched successfully',
      { pagination }
    );
  });
};

export default listInventoryByProjectController;
