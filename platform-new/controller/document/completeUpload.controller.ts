const completeUploadController = ({ completeDocumentUploadUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    logger.info('POST /documents/complete - request', { userId: user.id, requestId: res.locals.requestId });
    const document = await completeDocumentUploadUsecase(req.body, user.id);
    return ApiResponseHandler.created(res, document, 'Document saved successfully');
  });
};

export default completeUploadController;
