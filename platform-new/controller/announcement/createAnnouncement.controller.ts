const createAnnouncementController = ({
  createAnnouncementUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const announcement = await createAnnouncementUsecase(req.body, user);
    return ApiResponseHandler.created(
      res,
      announcement,
      'Announcement created successfully',
    );
  });
};

export default createAnnouncementController;
