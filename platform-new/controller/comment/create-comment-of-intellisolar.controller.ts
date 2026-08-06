const createCommentOfIntellisolarController = ({
  createCommentOfIntellisolarUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('POST /api/createCommentOfIntellisolar - create comment request', {
      userId: user.id,
      role: user.role, 
    });

    const comment = await createCommentOfIntellisolarUsecase(req.body, {
      id: user.id,
    });

    logger.info('POST /api/createCommentOfIntellisolar - comment created', {
      commentId: comment?.id,
      userId: user.id,
    });

    return ApiResponseHandler.created(res, comment, 'Comment created successfully');
  });
};

export default createCommentOfIntellisolarController;
