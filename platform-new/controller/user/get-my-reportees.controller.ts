const getMyReporteesController = ({ getMyReporteesUsecase, ApiResponseHandler, getPaginationParams, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;
    const pagination = getPaginationParams(req.query);

    logger.info('GET /users/my-reportees - list reportees request', { userId: currentUser.id, query: req.query, requestId: res.locals.requestId });

    const result = await getMyReporteesUsecase({
      currentUser,
      query: req.query,
      pagination,
    });

    return ApiResponseHandler.success(res, result.users, 'Reportees fetched successfully', { pagination: result.pagination });
  });
};

export default getMyReporteesController;
