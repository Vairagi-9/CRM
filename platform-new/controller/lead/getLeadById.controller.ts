import { toLeadResponse } from "./leadSerializer";

const getLeadByIdController = ({
  getLeadByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info("GET /leads/:id - request", {
      userId: req.currentUser?.id,
      leadId: req.params.id,
      requestId: res.locals.requestId,
    });

    const result = await getLeadByIdUsecase(req.params.id, req.currentUser);
    const serializedLead = toLeadResponse(result);

    return ApiResponseHandler.success(res, serializedLead, "Lead retrieved successfully");
  });
};

export default getLeadByIdController;
