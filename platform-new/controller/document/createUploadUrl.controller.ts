const createUploadUrlController = ({ createDocumentUploadUrlUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('POST /documents/upload-url - request', { userId: user.id, requestId: res.locals.requestId });

    const result = await createDocumentUploadUrlUsecase(req.body, user.id);

    logger.info('POST /documents/upload-url - generated', { documentId: result?.document?.id, requestId: res.locals.requestId });
    return ApiResponseHandler.created(res, result, 'Upload URL generated successfully');
  });
};

export default createUploadUrlController;
