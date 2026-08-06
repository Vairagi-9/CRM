import { CompanyFilters } from "../../types";

interface ListCompaniesDependencies {
  companyModel: {
    findAll: (filters: CompanyFilters) => Promise<{ companies: unknown[]; total: number }>;
  };
  getPaginationMeta: (
    total: number,
    params: { page: number; limit: number; sortBy: string; sortOrder: "asc" | "desc" },
  ) => unknown;
  logger: {
    info: (message: string, meta?: Record<string, unknown>) => void;
  };
}

const listCompaniesUsecaseFactory = ({
  companyModel,
  getPaginationMeta,
  logger,
}: ListCompaniesDependencies) => {
  return async (filters: CompanyFilters) => {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const sortBy = filters.sortBy ?? "created_at";
    const sortOrder: "asc" | "desc" = filters.sortOrder ?? "desc";

    const normalizedFilters: CompanyFilters = {
      ...filters,
      page,
      limit,
      sortBy,
      sortOrder,
    };

    logger.info("Listing companies with filters", { filters: normalizedFilters });

    const { companies, total } = await companyModel.findAll(normalizedFilters);
    const pagination = getPaginationMeta(total, {
      page,
      limit,
      sortBy,
      sortOrder,
    });

    logger.info("Companies listed", { total, page, limit });

    return { companies, pagination };
  };
};

export default listCompaniesUsecaseFactory;
