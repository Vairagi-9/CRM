const listProjectTypesController = ({ listProjectTypesUsecase, ApiResponseHandler, asyncHandler }: any) => {
  return asyncHandler(async (_req: any, res: any) => {
    const data = await listProjectTypesUsecase();
    return ApiResponseHandler.success(res, data, "Project types fetched successfully");
  });
};

export default listProjectTypesController;
