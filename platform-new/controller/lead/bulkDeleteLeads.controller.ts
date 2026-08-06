const bulkDeleteLeadsController = ({ bulkDeleteLeadsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const ids: string[] = Array.isArray(req.body.ids) ? req.body.ids : [];

    logger.info("DELETE /leads/bulk-delete - bulk delete request", {
      userId: user.id,
      count: ids.length,
      requestId: res.locals.requestId,
    });

    const result = await bulkDeleteLeadsUsecase(ids, user);

    logger.info("DELETE /leads/bulk-delete - completed", {
      userId: user.id,
      deleted: result.data.deleted,
      failed: result.data.failed.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, result.data, result.message);
  });
};

export default bulkDeleteLeadsController;