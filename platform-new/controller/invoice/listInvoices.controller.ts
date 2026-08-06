const listInvoicesController = ({
  listInvoicesUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getPaginationParams(req.query);

    const filters: any = {
      project_id: req.query.project_id,
      project_name: req.query.project_name,
      company_id: req.query.company_id,
      order_id: req.query.order_id,
      so_code: req.query.so_code,
      po_number: req.query.po_number,
      sales_person_name: req.query.sales_person_name,
      status: req.query.status,
      created_by: req.query.created_by,
      search: req.query.search,
      pi_date_from: req.query.pi_date_from,
      pi_date_to: req.query.pi_date_to,
      created_at_from: req.query.created_at_from,
      created_at_to: req.query.created_at_to,
      updated_at_from: req.query.updated_at_from,
      updated_at_to: req.query.updated_at_to,
      ...paginationParams,
    };

    const result = await listInvoicesUsecase(
      filters,
      user.id,
      user.permissions,
      user.role,
    );

    return ApiResponseHandler.success(
      res,
      result.invoices,
      "Invoices fetched successfully",
      { pagination: result.pagination },
    );
  });
};

export default listInvoicesController;
