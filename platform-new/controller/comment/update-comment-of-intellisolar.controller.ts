const updateCommentOfIntellisolarController = ({
  updateCommentOfIntellisolarUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('PATCH /api/updateCommentOfIntellisolar - update comment request', {
      commentId: req.body?.comment_id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const comment = await updateCommentOfIntellisolarUsecase(req.body, {
      id: user.id,
    });

    logger.info('PATCH /api/updateCommentOfIntellisolar - comment updated', {
      commentId: comment?.id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, comment, 'Comment updated successfully');
  });
};

export default updateCommentOfIntellisolarController;
