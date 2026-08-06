const listProjectSubtypesController = ({
  listProjectSubtypesUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const data = await listProjectSubtypesUsecase(req.params.id);
    return ApiResponseHandler.success(res, data, "Project subtypes fetched successfully");
  });
};

export default listProjectSubtypesController;
