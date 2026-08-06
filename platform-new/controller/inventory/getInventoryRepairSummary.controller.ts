const getInventoryRepairSummaryController = ({ getInventoryRepairSummaryUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (_req: any, res: any) => {
    logger.info('GET /inventory/movements/repair-summary', { requestId: res.locals.requestId });
    const summary = await getInventoryRepairSummaryUsecase();
    return ApiResponseHandler.success(res, summary, 'Inventory repair summary fetched successfully');
  });
};

export default getInventoryRepairSummaryController;
