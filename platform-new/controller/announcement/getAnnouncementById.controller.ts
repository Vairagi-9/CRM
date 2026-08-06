const getAnnouncementByIdController = ({
  getAnnouncementByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { announcementId } = req.params;

    logger.info('GET /announcements/:announcementId - get announcement request', {
      announcementId,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const announcement = await getAnnouncementByIdUsecase(announcementId, user);

    logger.info('GET /announcements/:announcementId - announcement returned', {
      announcementId,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      announcement,
      'Announcement fetched successfully',
    );
  });
};

export default getAnnouncementByIdController;
