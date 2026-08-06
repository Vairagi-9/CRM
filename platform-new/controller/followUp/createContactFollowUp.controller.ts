const createContactFollowUpController = ({
  createFollowUpUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const requestedContactType = req.body.contact_type ?? req.body.flag ?? null;

    logger.info("POST /contacts/:id/follow-ups - create follow up request", {
      userId: user.id,
      contactId: req.params.id,
      requestedContactType,
      requestId: res.locals.requestId,
    });

    const result = await createFollowUpUsecase(
      {
        ...req.body,
        contact_id: req.params.id,
        contact_type: requestedContactType ?? undefined,
      },
      user,
    );

    logger.info("POST /contacts/:id/follow-ups - follow up created", {
      userId: user.id,
      contactId: req.params.id,
      followUpId: result?.data?.id,
      contactType: result?.data?.contact_type ?? requestedContactType,
      created: result?.created,
      requestId: res.locals.requestId,
    });

    if (result?.created) {
      return ApiResponseHandler.created(
        res,
        result.data,
        result.message,
      );
    }

    return ApiResponseHandler.success(
      res,
      result?.data,
      result?.message ?? "No changes detected",
    );
  });
};

export default createContactFollowUpController;
