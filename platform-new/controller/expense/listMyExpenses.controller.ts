const listMyExpensesController = ({
  listMyExpensesUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
}: any) => {
  const getExpensePaginationParams = (query: any) => {
    const base = getPaginationParams(query);

    const rawLimit =
      query?.limit ??
      query?.pageSize ??
      query?.page_size ??
      query?.per_page ??
      query?.perPage;

    const rawPage =
      query?.page ??
      query?.pageNo ??
      query?.page_no ??
      query?.pageNumber ??
      query?.page_number;

    const parsedLimit =
      rawLimit === undefined || rawLimit === null || rawLimit === ""
        ? undefined
        : parseInt(String(Array.isArray(rawLimit) ? rawLimit[0] : rawLimit), 10);

    const parsedPage =
      rawPage === undefined || rawPage === null || rawPage === ""
        ? undefined
        : parseInt(String(Array.isArray(rawPage) ? rawPage[0] : rawPage), 10);

    return {
      ...base,
      limit:
        parsedLimit === undefined || Number.isNaN(parsedLimit)
          ? base.limit
          : Math.min(100, Math.max(1, parsedLimit)),
      page:
        parsedPage === undefined || Number.isNaN(parsedPage)
          ? base.page
          : Math.max(1, parsedPage),
    };
  };

  const getFirstValue = (value: unknown): string | undefined => {
    if (Array.isArray(value)) {
      const first = value.find((entry) => entry !== undefined && entry !== null && String(entry).trim());
      return first === undefined || first === null ? undefined : String(first);
    }
    if (value === undefined || value === null) return undefined;
    const normalized = String(value).trim();
    return normalized ? normalized : undefined;
  };

  const pickQueryValue = (query: any, keys: string[]): string | undefined => {
    for (const key of keys) {
      const value = getFirstValue(query[key]);
      if (value !== undefined) return value;
    }
    return undefined;
  };

  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getExpensePaginationParams(req.query);

    const filters: any = {
      project_id: pickQueryValue(req.query, ["project_id", "projectId"]),
      status: pickQueryValue(req.query, ["status", "expense_status", "expenseStatus"]),
      start_date: pickQueryValue(req.query, ["start_date", "startDate", "created_start_date", "createdStartDate"]),
      end_date: pickQueryValue(req.query, ["end_date", "endDate", "created_end_date", "createdEndDate"]),
      submitted_start_date: pickQueryValue(req.query, ["submitted_start_date", "submittedStartDate", "submitted_from", "submittedFrom"]),
      submitted_end_date: pickQueryValue(req.query, ["submitted_end_date", "submittedEndDate", "submitted_to", "submittedTo"]),
      approved_start_date: pickQueryValue(req.query, ["approved_start_date", "approvedStartDate", "approved_from", "approvedFrom"]),
      approved_end_date: pickQueryValue(req.query, ["approved_end_date", "approvedEndDate", "approved_to", "approvedTo"]),
      min_total_amount: pickQueryValue(req.query, ["min_total_amount", "minTotalAmount"]),
      max_total_amount: pickQueryValue(req.query, ["max_total_amount", "maxTotalAmount"]),
      has_pending_items: pickQueryValue(req.query, ["has_pending_items", "hasPendingItems"]),
      has_rejected_items: pickQueryValue(req.query, ["has_rejected_items", "hasRejectedItems"]),
      item_status: pickQueryValue(req.query, ["item_status", "itemStatus"]),
      item_category: pickQueryValue(req.query, ["item_category", "itemCategory"]),
      item_start_date: pickQueryValue(req.query, ["item_start_date", "itemStartDate", "item_from", "itemFrom"]),
      item_end_date: pickQueryValue(req.query, ["item_end_date", "itemEndDate", "item_to", "itemTo"]),
      min_item_amount: pickQueryValue(req.query, ["min_item_amount", "minItemAmount"]),
      max_item_amount: pickQueryValue(req.query, ["max_item_amount", "maxItemAmount"]),
      search: pickQueryValue(req.query, ["search", "q"]),
      ...paginationParams,
      sortBy: paginationParams.sortBy === "createdAt" ? "created_at" : paginationParams.sortBy,
    };

    const result = await listMyExpensesUsecase(filters, user.id, user.role, user.permissions);

    const embedPagination =
      String(req.query?.embed_pagination ?? req.query?.embedPagination ?? "").trim() === "1";

    return ApiResponseHandler.success(
      res,
      embedPagination ? { expenses: result.expenses, pagination: result.pagination } : result.expenses,
      "My expenses fetched successfully",
      { pagination: result.pagination },
    );
  });
};

export default listMyExpensesController;
