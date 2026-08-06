const listDocumentsController = ({
  listDocumentsUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('GET /documents - list', { requestId: res.locals.requestId });
    const paginationParams = getPaginationParams(req.query);
    const effectiveLimit =
      req.query.limit !== undefined ? paginationParams.limit : 50;
    const includeSystemFiles = String(req.query.include_system_files || '').toLowerCase() === 'true';
    const filters = {
      ...req.query,
      ...paginationParams,
      limit: effectiveLimit,
      exclude_system_files: !includeSystemFiles,
    };
    const { documents, pagination } = await listDocumentsUsecase(filters);
    return ApiResponseHandler.success(
      res,
      documents,
      'Documents fetched successfully',
      { pagination },
    );
  });
};

export default listDocumentsController;
