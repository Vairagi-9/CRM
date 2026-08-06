import { resolveContactTypeInput } from "../../utils/contactType";

const importContactsController = ({ importContactsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const file = req.file;
    const contactType = resolveContactTypeInput(req.body);
    const contactRecordType = req.body.type === "perm" ? "perm" : "temp";

    logger.info("POST /contacts/import - request", {
      userId: user.id,
      contactType,
      contactRecordType,
      requestId: res.locals.requestId,
    });

    const result = await importContactsUsecase(
      file?.buffer,
      user.id,
      contactType,
      contactRecordType,
    );

    logger.info("POST /contacts/import - completed", {
      userId: user.id,
      contactType,
      contactRecordType,
      imported: result.imported_count,
      failed: result.failed_count,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, result, "Contacts imported successfully");
  });
};

export default importContactsController;
