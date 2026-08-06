import { toLeadResponse } from "./leadSerializer";

const listLeadsController = ({
  listLeadsUsecase,
  ApiResponseHandler,
  asyncHandler,
  getPaginationParams,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const paginationParams = getPaginationParams(req.query);
    const result = await listLeadsUsecase(
      {
        search: req.query.search,
        status: req.query.status,
        assigned_to: req.query.assigned_to,
        created_by: req.query.created_by,
        accessible_to_user_id: req.query.accessible_to_user_id,
        priority: req.query.priority,
        contact_type: req.query.contact_type,
        company_id: req.query.company_id,
        company_name: req.query.company_name,
        city: req.query.city,
        state: req.query.state,
        designation: req.query.designation,
        created_at: req.query.created_at,
        created_at_from: req.query.created_at_from,
        created_at_to: req.query.created_at_to,
        start_date: req.query.start_date,
        end_date: req.query.end_date,
        has_email: req.query.has_email,
        has_phone: req.query.has_phone,
        is_transferred: req.query.is_transferred,
        page: paginationParams.page,
        limit: paginationParams.limit,
      },
      req.currentUser,
    );

    const serializedLeads = result.items.map(toLeadResponse);

    return ApiResponseHandler.success(
      res,
      serializedLeads,
      "Leads fetched successfully",
      { pagination: result.pagination },
    );
  });
};

export default listLeadsController;
