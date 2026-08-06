const deleteContactController = ({ deleteContactUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const ids: string[] = Array.isArray(req.body.ids) ? req.body.ids : [];
    const contactType: string | undefined = req.body.contact_type ?? req.query.contact_type ?? undefined;

    logger.info("DELETE /contacts/bulk-delete - bulk delete request", {
      userId: user.id,
      count: ids.length,
      contactType,
      requestId: res.locals.requestId,
    });

    const result = await deleteContactUsecase(ids, contactType, user);

    logger.info("DELETE /contacts/bulk-delete - completed", {
      userId: user.id,
      deleted: result.data.deleted,
      failed: result.data.failed.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, result.data, result.message);
  });
};

export default deleteContactController;
