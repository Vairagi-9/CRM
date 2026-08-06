import { toFileContactResponse } from "./fileContactResponse";

const pickQueryString = (query: any, key: string) => {
  const value = query[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
};

const pickQueryBoolean = (query: any, key: string) => {
  const value = query[key];
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
};

const listFileContactsByImportFileController = ({
  listFileContactsByImportFileUsecase,
  ApiResponseHandler,
  asyncHandler,
  getPaginationParams,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const paginationParams = getPaginationParams(req.query);
    const result = await listFileContactsByImportFileUsecase(
      req.params.id,
      {
        search: pickQueryString(req.query, "search"),
        status: pickQueryString(req.query, "status"),
        company_id: pickQueryString(req.query, "company_id"),
        company_name: pickQueryString(req.query, "company_name"),
        city: pickQueryString(req.query, "city"),
        state: pickQueryString(req.query, "state"),
        designation: pickQueryString(req.query, "designation"),
        created_by: pickQueryString(req.query, "created_by"),
        start_date: pickQueryString(req.query, "start_date"),
        end_date: pickQueryString(req.query, "end_date"),
        has_email: pickQueryBoolean(req.query, "has_email"),
        has_phone: pickQueryBoolean(req.query, "has_phone"),
        is_transferred_to_lead: pickQueryBoolean(req.query, "is_transferred_to_lead"),
        page: paginationParams.page,
        limit: paginationParams.limit,
      },
      req.currentUser,
    );

    const metadataFieldOrder = Array.isArray(result.fields?.metadata) ? result.fields.metadata : [];
    const serializedContacts = result.items.map((contact: any) =>
      toFileContactResponse(contact, metadataFieldOrder),
    );

    return ApiResponseHandler.success(
      res,
      {
        import_file: result.importFile,
        contacts: serializedContacts,
        fields: result.fields ?? { standard: [], metadata: [] },
      },
      "File contacts fetched successfully",
      { pagination: result.pagination },
    );
  });
};

export default listFileContactsByImportFileController;
