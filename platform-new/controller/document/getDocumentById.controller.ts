const getDocumentByIdController = ({ getDocumentByIdUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    logger.info('GET /documents/:id - request', { documentId: id, requestId: res.locals.requestId });
    const document = await getDocumentByIdUsecase(id);
    return ApiResponseHandler.success(res, document, 'Document fetched successfully');
  });
};

export default getDocumentByIdController;
