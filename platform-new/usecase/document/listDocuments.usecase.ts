const listDocumentsUsecase = ({ documentModel, getPaginationMeta, logger }: any) => {
  return async (filters: any) => {
    logger.info('Listing documents', { filters });
    const { documents, total } = await documentModel.list(filters);
    return {
      documents,
      pagination: getPaginationMeta(total, {
        page: filters.page ?? 1,
        limit: filters.limit ?? 50,
        sortBy: 'uploaded_at',
        sortOrder: 'desc',
      }),
    };
  };
};

export default listDocumentsUsecase;
