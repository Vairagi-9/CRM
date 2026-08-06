const updateContactController = ({ updateContactUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const requestedContactType = req.body.contact_type ?? req.body.flag ?? null;

    logger.info("PATCH /contacts/:id - update contact request", {
      userId: user.id,
      requestedContactType,
      contactId: req.params.id,
      requestId: res.locals.requestId,
    });

    const result = await updateContactUsecase(
      req.params.id,
      {
        ...req.body,
        contact_type: requestedContactType ?? undefined,
      },
      user,
    );

    logger.info("PATCH /contacts/:id - contact updated", {
      userId: user.id,
      contactType: result?.data?.contact_type ?? requestedContactType,
      contactId: req.params.id,
      requestId: res.locals.requestId,
    });
    return ApiResponseHandler.success(res, result.data, result.message);
  });
};

export default updateContactController;
