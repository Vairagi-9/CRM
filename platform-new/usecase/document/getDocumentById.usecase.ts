const getDocumentByIdUsecase = ({ documentModel, NotFoundError, logger }: any) => {
  return async (documentId: string) => {
    const document = await documentModel.findById(documentId);
    if (!document || document.is_deleted) {
      throw new NotFoundError('Document not found');
    }
    logger.info('Fetched document', { documentId });
    return document;
  };
};

export default getDocumentByIdUsecase;
