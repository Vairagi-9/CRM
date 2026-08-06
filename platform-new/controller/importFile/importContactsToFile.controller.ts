const importContactsToFileController = ({
  importContactsToFileUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info("POST /import-files/import - request", {
      userId: req.currentUser?.id,
      requestId: res.locals.requestId,
    });

    // Validate file type
    const allowedMimeTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel', // .xls
      'text/csv',
    ];

    if (req.file && !allowedMimeTypes.includes(req.file.mimetype)) {
      return ApiResponseHandler.error(
        res,
        "Only Excel (.xlsx, .xls) and CSV files are allowed",
        400,
      );
    }

    const result = await importContactsToFileUsecase(
      req.file?.buffer,
      req.file?.originalname || "Imported File",
      req.body?.name,
      req.body?.state,
      req.currentUser,
    );

    return ApiResponseHandler.success(res, result, "File contacts imported successfully");
  });
};

export default importContactsToFileController;
