const listExpensesController = ({
  listExpensesUsecase,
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

  const parseProjectIds = (raw: unknown): string[] | undefined => {
    if (Array.isArray(raw)) {
      const values = raw.map((entry) => String(entry ?? "").trim()).filter(Boolean);
      return values.length ? values : undefined;
    }

    if (typeof raw === "string") {
      const normalized = raw.trim();
      if (!normalized) return undefined;

      if (normalized.startsWith("[") && normalized.endsWith("]")) {
        try {
          const parsed = JSON.parse(normalized);
          if (Array.isArray(parsed)) {
            const values = parsed.map((entry) => String(entry ?? "").trim()).filter(Boolean);
            return values.length ? values : undefined;
          }
        } catch {
          // fallback to comma-split below
        }
      }

      const values = normalized.split(",").map((entry) => entry.trim()).filter(Boolean);
      return values.length ? values : undefined;
    }

    return undefined;
  };

  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getExpensePaginationParams(req.query);
    // const projectIds = parseProjectIds(req.query);

    const projectIds =
      parseProjectIds(req.query.project_ids) ??
      parseProjectIds(req.query.projectIds);

    const filters: any = {
      created_by: pickQueryValue(req.query, ["created_by", "createdBy"]),
      updated_by: pickQueryValue(req.query, ["updated_by", "updatedBy"]),
      approved_by: pickQueryValue(req.query, ["approved_by", "approvedBy"]),
      project_id: pickQueryValue(req.query, ["project_id", "projectId"]),
      project_ids: projectIds,
      status: pickQueryValue(req.query, ["status", "expense_status", "expenseStatus"]),
      start_date: pickQueryValue(req.query, ["start_date", "startDate", "created_start_date", "createdStartDate"]),
      end_date: pickQueryValue(req.query, ["end_date", "endDate", "created_end_date", "createdEndDate"]),
      submitted_start_date: pickQueryValue(req.query, ["submitted_start_date", "submittedStartDate", "submitted_from", "submittedFrom"]),
      submitted_end_date: pickQueryValue(req.query, ["submitted_end_date", "submittedEndDate", "submitted_to", "submittedTo"]),
      approved_start_date: pickQueryValue(req.query, ["approved_start_date", "approvedStartDate", "approved_from", "approvedFrom"]),
      approved_end_date: pickQueryValue(req.query, ["approved_end_date", "approvedEndDate", "approved_to", "approvedTo"]),
      updated_start_date: pickQueryValue(req.query, ["updated_start_date", "updatedStartDate", "updated_from", "updatedFrom"]),
      updated_end_date: pickQueryValue(req.query, ["updated_end_date", "updatedEndDate", "updated_to", "updatedTo"]),
      min_total_amount: pickQueryValue(req.query, ["min_amount_claimed", "minAmountClaimed", "min_total_amount", "minTotalAmount"]),
      max_total_amount: pickQueryValue(req.query, ["max_amount_claimed", "maxAmountClaimed", "max_total_amount", "maxTotalAmount"]),
      min_approved_amount: pickQueryValue(req.query, ["min_amount_passed", "minAmountPassed", "min_approved_amount", "minApprovedAmount"]),
      max_approved_amount: pickQueryValue(req.query, ["max_amount_passed", "maxAmountPassed", "max_approved_amount", "maxApprovedAmount"]),
      has_pending_items: pickQueryValue(req.query, ["has_pending_items", "hasPendingItems"]),
      has_rejected_items: pickQueryValue(req.query, ["has_rejected_items", "hasRejectedItems"]),
      item_status: pickQueryValue(req.query, ["item_status", "itemStatus"]),
      item_category: pickQueryValue(req.query, ["item_category", "itemCategory"]),
      table_type: pickQueryValue(req.query, ["table_type", "tableType"]),
      so_code: pickQueryValue(req.query, ["so_code", "soCode"]),
      location: pickQueryValue(req.query, ["location", "locations"]),
      item_start_date: pickQueryValue(req.query, ["item_start_date", "itemStartDate", "item_from", "itemFrom"]),
      item_end_date: pickQueryValue(req.query, ["item_end_date", "itemEndDate", "item_to", "itemTo"]),
      min_item_amount: pickQueryValue(req.query, ["min_item_amount", "minItemAmount"]),
      max_item_amount: pickQueryValue(req.query, ["max_item_amount", "maxItemAmount"]),
      search: pickQueryValue(req.query, ["search", "q"]),
      ...paginationParams,
      sortBy:
        paginationParams.sortBy === "createdAt"
          ? "created_at"
          : paginationParams.sortBy === "amount_claimed"
            ? "total_amount"
            : paginationParams.sortBy === "amount_passed"
              ? "total_approved_amount"
              : paginationParams.sortBy,
    };

    const result = await listExpensesUsecase(
      filters,
      user.id,
      user.role,
      user.permissions,
    );

    const embedPagination =
      String(req.query?.embed_pagination ?? req.query?.embedPagination ?? "").trim() === "1";

    return ApiResponseHandler.success(
      res,
      embedPagination ? { expenses: result.expenses, pagination: result.pagination } : result.expenses,
      "Expenses fetched successfully",
      { pagination: result.pagination },
    );
  });
};

export default listExpensesController;
