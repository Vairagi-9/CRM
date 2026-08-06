import {
  ORGANIZATION_CONTACT_TYPE,
  resolveContactTypeInputWithFallback,
} from "../../utils/contactType";

const getContactSummaryController = ({ getContactSummaryUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;
    const contactType = resolveContactTypeInputWithFallback(
      req.query,
      ORGANIZATION_CONTACT_TYPE,
    );
    const filters = {
      contact_type: contactType,
      status: req.query.status,
      assigned_to: req.query.assigned_to,
      created_by: req.query.created_by,
    };

    logger.info("GET /contacts/summary - summary request", {
      contactType,
      requestId: res.locals.requestId,
    });

    const summary = await getContactSummaryUsecase(filters, currentUser);

    logger.info("GET /contacts/summary - summary returned", {
      contactType,
      requestId: res.locals.requestId,
    });
    return ApiResponseHandler.success(res, summary, "Contact summary fetched successfully");
  });
};

export default getContactSummaryController;
