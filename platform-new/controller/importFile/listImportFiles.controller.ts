const toImportFileListItemResponse = (importFile: any) => ({
  id: importFile.id,
  name: importFile.name,
  state: importFile.state ?? null,
  created_by: importFile.created_by,
  created_by_name: importFile.created_by_name ?? null,
  created_at: importFile.created_at,
  contact_count: importFile.contact_count ?? 0,
  lead_count: importFile.lead_count ?? 0,
});

const listImportFilesController = ({
  listImportFilesUsecase,
  ApiResponseHandler,
  asyncHandler,
  getPaginationParams,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const paginationParams = getPaginationParams(req.query);
    const result = await listImportFilesUsecase(
      {
        search: req.query.search,
        page: paginationParams.page,
        limit: paginationParams.limit,
      },
      req.currentUser,
    );

    const serializedImportFiles = result.items.map(toImportFileListItemResponse);

    return ApiResponseHandler.success(
      res,
      serializedImportFiles,
      "Import files fetched successfully",
      { pagination: result.pagination },
    );
  });
};

export default listImportFilesController;
