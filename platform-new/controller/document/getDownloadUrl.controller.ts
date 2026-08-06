const getDownloadUrlController = ({ getDocumentDownloadUrlUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('GET /documents/:id/download-url - request', { userId: user.id, documentId: id, requestId: res.locals.requestId });

    const result = await getDocumentDownloadUrlUsecase(id, user.id, { download: req.query.download === 'true' });

    logger.info('GET /documents/:id/download-url - generated', { userId: user.id, documentId: id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, result, 'Download URL generated successfully');
  });
};

export default getDownloadUrlController;
