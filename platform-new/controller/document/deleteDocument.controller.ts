const deleteDocumentController = ({ deleteDocumentUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    logger.info('DELETE /documents/:id - request', { documentId: id, userId: user.id, requestId: res.locals.requestId });
    const result = await deleteDocumentUsecase(id, user.id);
    return ApiResponseHandler.success(res, result, 'Document deleted successfully');
  });
};

export default deleteDocumentController;
