import { toFileContactResponse } from "./fileContactResponse";

const updateFileContactController = ({
  updateFileContactUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info("PUT /file-contacts/:id - request", {
      userId: req.currentUser?.id,
      fileContactId: req.params.id,
      requestId: res.locals.requestId,
    });

    const result = await updateFileContactUsecase(
      req.params.id,
      req.body,
      req.currentUser,
    );

    const serializedContact = toFileContactResponse(result.contact);

    logger.info("PUT /file-contacts/:id - response", {
      fileContactId: req.params.id,
      hasChanges: result.changes.hasChanges,
      changedFields: result.changes.changedFields,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      {
        contact: serializedContact,
        changes: {
          hasChanges: result.changes.hasChanges,
          changedFields: result.changes.changedFields,
        },
      },
      result.message,
    );
  });
};

export default updateFileContactController;
