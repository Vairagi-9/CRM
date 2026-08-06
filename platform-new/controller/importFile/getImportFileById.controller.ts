const toImportFileDetailResponse = (importFile: any) => ({
  id: importFile.id,
  name: importFile.name,
  created_by: importFile.created_by,
  created_by_name: importFile.created_by_name ?? null,
  created_at: importFile.created_at,
  contact_count: importFile.contact_count ?? 0,
  lead_count: importFile.lead_count ?? 0,
});

const getImportFileByIdController = ({
  getImportFileByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const result = await getImportFileByIdUsecase(req.params.id, req.currentUser);
    const serializedImportFile = toImportFileDetailResponse(result);

    return ApiResponseHandler.success(res, serializedImportFile, "Import file fetched successfully");
  });
};

export default getImportFileByIdController;
