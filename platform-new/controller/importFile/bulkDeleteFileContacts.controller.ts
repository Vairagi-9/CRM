const bulkDeleteFileContactsController = ({ bulkDeleteFileContactsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const ids: string[] = Array.isArray(req.body.ids) ? req.body.ids : [];

    logger.info("DELETE /import-files/contacts/bulk-delete - bulk delete request", {
      userId: user.id,
      count: ids.length,
      requestId: res.locals.requestId,
    });

    const result = await bulkDeleteFileContactsUsecase(ids, user);

    logger.info("DELETE /import-files/contacts/bulk-delete - completed", {
      userId: user.id,
      deleted: result.data.deleted,
      failed: result.data.failed.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, result.data, result.message);
  });
};

export default bulkDeleteFileContactsController;