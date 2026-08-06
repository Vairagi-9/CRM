import {
  ORGANIZATION_CONTACT_TYPE,
  resolveContactTypeInputWithFallback,
} from "../../utils/contactType";

const getContactsCountController = ({ getContactsCountUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const contactType = resolveContactTypeInputWithFallback(
      req.query,
      ORGANIZATION_CONTACT_TYPE,
    );
    const currentUser = req.currentUser;
    const filters = {
      contact_type: contactType,
      search: req.query.search,
      status: req.query.status,
      company_id: req.query.company_id,
      company_name: req.query.company_name,
      created_by_name: req.query.created_by_name,
      updated_by_name: req.query.updated_by_name,
      designation: req.query.designation,
      city: req.query.city,
      state: req.query.state,
      created_by: req.query.created_by,
      updated_by: req.query.updated_by,
      assigned_to: req.query.assigned_to,
      type: req.query.type,
      start_date: req.query.start_date ? new Date(req.query.start_date) : undefined,
      end_date: req.query.end_date ? new Date(req.query.end_date) : undefined,
      updated_at: req.query.updated_at ? new Date(req.query.updated_at) : undefined,
    };

    logger.info("GET /contacts/count - count contacts request", {
      query: req.query,
      contactType,
      requestId: res.locals.requestId,
    });

    const count = await getContactsCountUsecase(filters, currentUser);

    logger.info("GET /contacts/count - count returned", {
      count,
      contactType,
      requestId: res.locals.requestId,
    });
    return ApiResponseHandler.success(res, { count }, "Contacts count fetched successfully");
  });
};

export default getContactsCountController;
