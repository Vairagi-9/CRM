// controllers/company/listCompaniesController.ts
// Het Darji
import { CompanyFilters } from '../../types/company.types';

const listCompaniesControllerFactory = ({
  listCompaniesUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getPaginationParams(req.query);
    const createdStartDate =
      req.query.created_start_date ?? req.query.start_date;
    const createdEndDate =
      req.query.created_end_date ?? req.query.end_date;

    const filters: CompanyFilters = {
      page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 10,
      search: req.query.search as string,
      company_name: req.query.company_name as string,
      address: req.query.address as string,
      project_id: req.query.project_id as string,
      has_projects:
        req.query.has_projects === undefined
          ? undefined
          : String(req.query.has_projects) === "true",
      city: req.query.city as string,
      state: req.query.state as string,
      created_by: req.query.created_by as string,
      updated_by: req.query.updated_by as string,
      start_date: createdStartDate ? new Date(createdStartDate as string) : undefined,
      end_date: createdEndDate ? new Date(createdEndDate as string) : undefined,
      updated_start_date: req.query.updated_start_date
        ? new Date(req.query.updated_start_date as string)
        : undefined,
      updated_end_date: req.query.updated_end_date
        ? new Date(req.query.updated_end_date as string)
        : undefined,
      ...paginationParams,
      sortBy:
        paginationParams.sortBy === "createdAt"
          ? "created_at"
          : paginationParams.sortBy === "updatedAt"
            ? "updated_at"
            : paginationParams.sortBy,
      sortOrder: paginationParams.sortOrder,
    };

    logger.info("GET /companies - list companies request", {
      userId: user?.id,
      filters,
      requestId: res.locals.requestId,
    });

    const { companies, pagination } = await listCompaniesUsecase(filters);

    logger.info("GET /companies - companies listed", {
      userId: user?.id,
      count: companies.length,
      requestId: res.locals.requestId,
    });

    const companyList = companies.map((company: any) => ({
      id: company.id,
      name: company.name,
      logo: company.logo ?? null,
      website: company.website ?? null,
      address_line_1: company.address_line_1 ?? null,
      address_line_2: company.address_line_2 ?? null,
      city: company.city ?? null,
      state: company.state ?? null,
      pin_code: company.pin_code ?? null,
      emails: Array.isArray(company.emails) ? company.emails : [],
      phones: Array.isArray(company.phones) ? company.phones : [],
      created_by: company.created_by ?? null,
      created_by_email: company.created_by_email ?? null,
      created_by_name: company.created_by_name ?? null,
      updated_by: company.updated_by ?? null,
      updated_by_email: company.updated_by_email ?? null,
      updated_by_name: company.updated_by_name ?? null,
      created_at: company.created_at,
      updated_at: company.updated_at ?? null,
      projects_count: typeof company.projects_count === "number" ? company.projects_count : 0,
      projects: Array.isArray(company.projects)
        ? company.projects.map((project: any) => ({
            project_id: project.project_id,
            project_name: project.project_name ?? null,
            project_description: project.project_description ?? null,
            project_stage: project.project_stage ?? null,
          }))
        : [],
    }));

    return ApiResponseHandler.success(
      res,
      companyList,
      "Companies fetched successfully",
      { pagination },
    );
  });
};

export default listCompaniesControllerFactory;
