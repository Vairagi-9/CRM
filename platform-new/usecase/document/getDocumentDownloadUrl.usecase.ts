const getDocumentDownloadUrlUsecase = ({ documentModel, createDownloadPresignedUrl, createPublicUrl, NotFoundError, logger }: any) => {
  return async (documentId: string, userId: string, options?: { download?: boolean }) => {
    const document = await documentModel.findById(documentId);
    if (!document || document.is_deleted) {
      throw new NotFoundError('Document not found');
    }

    logger.info('Generating document download URL', { documentId, userId });
    const safeName = document.file_name ? encodeURIComponent(document.file_name) : 'download';
    const disposition = options?.download ? `attachment; filename="${safeName}"; filename*=UTF-8''${safeName}` : undefined;
    const downloadUrl = document.file_path?.startsWith('avatars/')
      ? createPublicUrl(document.file_path)
      : await createDownloadPresignedUrl(document.file_path, document.file_type, disposition);
    return { downloadUrl, document };
  };
};

export default getDocumentDownloadUrlUsecase;
