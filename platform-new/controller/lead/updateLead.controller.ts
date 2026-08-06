import { toLeadResponse } from "./leadSerializer";

const updateLeadController = ({
  updateLeadUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info("PATCH /leads/:id - request", {
      userId: req.currentUser?.id,
      leadId: req.params.id,
      body: req.body,
      requestId: res.locals.requestId,
    });

    const result = await updateLeadUsecase(
      req.params.id,
      {
        description: req.body.description,
        accessibility: req.body.accessibility,
        assigned_users: req.body.assigned_users,
        priority: req.body.priority,
      },
      req.currentUser,
    );

    const serializedLead = result ? toLeadResponse(result) : result;

    return ApiResponseHandler.success(res, serializedLead, "Lead updated successfully");
  });
};

export default updateLeadController;
