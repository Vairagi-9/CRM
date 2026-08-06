import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import appToast from "@/components/common/toast";
import { api, getErrorMessage } from "../../api";
import { companyEndpoints } from "../../endpoints";
import { projectEndpoints } from "../../endpoints";
import { useGetDocumentByIdQuery, useGetDownloadUrlQuery } from "../documentAPI";

export interface CompanyProjectListItem {
  project_id: string;
  project_name?: string | null;
  project_description?: string | null;
  project_stage?: string | null;
}

export interface CompanyContactListItem {
  id: string;
  name?: string | null;
  designation?: string | null;
  emails?: string[];
  phone_numbers?: string[];
  created_at?: string | null;
  current_status?: string | null;
}

export interface ApiCompanyListItem {
  company_id: string;
  company_name: string;
  projects: CompanyProjectListItem[];
  projects_count?: number;
  created_by?: string | null;
  created_by_name?: string | null;
  created_by_email?: string | null;
  updated_by?: string | null;
  updated_by_name?: string | null;
  updated_by_email?: string | null;
  id?: string;
  name?: string;
}

export interface ApiCompany {
  id: string;
  name: string;
  logo?: string | null;
  website?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  emails?: string[];
  phones?: string[];
  created_by?: string | null;
  updated_by?: string | null;
  created_at: string;
  updated_at?: string | null;
  created_by_email?: string | null;
  created_by_name?: string | null;
  updated_by_email?: string | null;
  updated_by_name?: string | null;
  projects_count?: number;
  projects?: CompanyProjectListItem[];
  organization_contacts_count?: number;
  organization_contacts?: CompanyContactListItem[];
  my_contacts_count?: number;
  my_contacts?: CompanyContactListItem[];
  contacts_count?: number;
}

export interface CompanyCreateInput {
  name: string;
  website?: string;
  logo?: string;
  emails?: string[];
  phones?: string[];
  address?: {
    address_line_1?: string;
    address_line_2?: string;
    city?: string;
    state?: string;
    pin_code?: string;
  };
}

export type CompanyUpdateInput = Partial<CompanyCreateInput>;

export interface CompanyListFilters {
  search?: string;
  state?: string;
  has_projects?: "true" | "false" | "";
  start_date?: string;
  end_date?: string;
  sortBy?: "name" | "city" | "state" | "created_at" | "updated_at";
  sortOrder?: "asc" | "desc";
}

export interface GetCompaniesResponse {
  success: boolean;
  data: ApiCompanyListItem[] | { companies?: ApiCompanyListItem[] };
  message?: string;
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    requestId?: string;
  };
}

export interface CompanyDetailResponse {
  success: boolean;
  data: ApiCompany;
  message?: string;
  meta?: { requestId?: string };
}

export interface CompanyMutationResponse {
  success: boolean;
  data: ApiCompany | Record<string, unknown>;
  message?: string;
  meta?: { requestId?: string };
}

export interface CompanyDeleteResponse {
  success: boolean;
  data: {
    deleted: number;
    deletedIds: string[];
    failed: Array<{ id: string; reason: string }>;
  };
  message?: string;
  meta?: { requestId?: string };
}

export interface CompanyProjectSummary {
  company_id: string;
  company_name: string;
  total_projects: number;
  completed_projects: number;
  running_projects: number;
}

export interface CompanyProjectSummaryResponse {
  success: boolean;
  data: CompanyProjectSummary;
  message?: string;
  meta?: { requestId?: string };
}

export interface CompanyLinkedProject {
  id: string;
  name: string;
  description?: string | null;
  stage_id?: string | null;
  stage_name?: string | null;
  company_id: string;
  company_name?: string | null;
  logo?: string | null;
}

export interface CompanyLinkedProjectsResponse {
  success: boolean;
  data: CompanyLinkedProject[];
  message?: string;
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    requestId?: string;
  };
}

export interface CompanyOption {
  value: string;
  label: string;
}

const DOCUMENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const getCompanyLogoDocumentId = (logo?: string | null) => {
  const normalized = typeof logo === "string" ? logo.trim() : "";
  return DOCUMENT_ID_PATTERN.test(normalized) ? normalized : undefined;
};

export const getCompanyLogoDirectUrl = (logo?: string | null) => {
  const normalized = typeof logo === "string" ? logo.trim() : "";
  if (!normalized) return undefined;
  if (getCompanyLogoDocumentId(normalized)) return undefined;
  return /^https?:\/\//i.test(normalized) ? normalized : undefined;
};

export const useResolvedCompanyLogo = (logo?: string | null) => {
  const documentId = getCompanyLogoDocumentId(logo);
  const directUrl = getCompanyLogoDirectUrl(logo);
  const { data: logoDocument, isLoading: isLogoDocumentLoading } = useGetDocumentByIdQuery(documentId);
  const { data: logoDownloadData, isLoading: isLogoDownloadLoading } = useGetDownloadUrlQuery(documentId);

  return {
    documentId,
    document: logoDocument,
    fileName: logoDocument?.file_name,
    logoUrl: logoDownloadData?.downloadUrl ?? directUrl,
    isLoading: Boolean(documentId) && (isLogoDocumentLoading || isLogoDownloadLoading),
  };
};

const normalizeCompanyList = (
  payload: GetCompaniesResponse["data"],
): ApiCompanyListItem[] => {
  if (Array.isArray(payload)) {
    return payload.map((item) => ({
      company_id: item.company_id ?? item.id ?? "",
      company_name: item.company_name ?? item.name ?? "",
      projects: Array.isArray(item.projects) ? item.projects : [],
      projects_count: item.projects_count,
      created_by: item.created_by,
      created_by_name: item.created_by_name,
      created_by_email: item.created_by_email,
      updated_by: item.updated_by,
      updated_by_name: item.updated_by_name,
      updated_by_email: item.updated_by_email,
      id: item.id,
      name: item.name,
    }));
  }

  if (payload && typeof payload === "object" && Array.isArray(payload.companies)) {
    return payload.companies.map((item) => ({
      company_id: item.company_id ?? item.id ?? "",
      company_name: item.company_name ?? item.name ?? "",
      projects: Array.isArray(item.projects) ? item.projects : [],
      projects_count: item.projects_count,
      created_by: item.created_by,
      created_by_name: item.created_by_name,
      created_by_email: item.created_by_email,
      updated_by: item.updated_by,
      updated_by_name: item.updated_by_name,
      updated_by_email: item.updated_by_email,
      id: item.id,
      name: item.name,
    }));
  }

  return [];
};

export const formatCompanyLocation = (company: Partial<ApiCompany>) => {
  const parts = [company.city, company.state, company.pin_code]
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean);

  return parts.length ? parts.join(", ") : "—";
};

export const getCompanyOptions = async (search = ""): Promise<CompanyOption[]> => {
  const { data } = await api.get<GetCompaniesResponse>(companyEndpoints.GET_COMPANY_LIST, {
    params: { search, page: 1, limit: 10, sortBy: "name", sortOrder: "asc" },
  });

  const companies = normalizeCompanyList(data?.data);

  return companies.map((company) => ({
    value: company.company_id,
    label: company.company_name,
  }));
};

export const useGetCompaniesQuery = (
  page: number,
  limit: number,
  filters: CompanyListFilters = {},
  enabled = true,
) =>
  useQuery({
    queryKey: [
      "companies",
      page,
      limit,
      filters.search ?? "",
      filters.state ?? "",
      filters.has_projects ?? "",
      filters.start_date ?? "",
      filters.end_date ?? "",
      filters.sortBy ?? "created_at",
      filters.sortOrder ?? "desc",
    ],
    queryFn: async () => {
      const { data } = await api.get<GetCompaniesResponse>(companyEndpoints.GET_COMPANY_LIST, {
        params: {
          page,
          limit,
          search: filters.search?.trim() ? filters.search.trim() : undefined,
          state: filters.state?.trim() ? filters.state.trim() : undefined,
          has_projects: filters.has_projects || undefined,
          start_date: filters.start_date?.trim() ? filters.start_date.trim() : undefined,
          end_date: filters.end_date?.trim() ? filters.end_date.trim() : undefined,
          sortBy: filters.sortBy ?? "created_at",
          sortOrder: filters.sortOrder ?? "desc",
        },
      });

      return {
        ...data,
        data: normalizeCompanyList(data?.data),
      };
    },
    enabled,
  });

export const useGetCompanyByIdQuery = (id?: string) =>
  useQuery({
    queryKey: ["company", id],
    queryFn: async () => {
      if (!id) return null;
      const { data } = await api.get<CompanyDetailResponse>(companyEndpoints.GET_COMPANY_BY_ID(id));
      return data;
    },
    enabled: Boolean(id),
  });

export const useGetCompanyProjectSummaryQuery = (id?: string) =>
  useQuery({
    queryKey: ["company", id, "project-summary"],
    queryFn: async () => {
      if (!id) return null;
      const { data } = await api.get<CompanyProjectSummaryResponse>(companyEndpoints.GET_COMPANY_PROJECT_SUMMARY(id));
      return data;
    },
    enabled: Boolean(id),
  });

export const useGetCompanyLinkedProjectsQuery = (companyId?: string) =>
  useQuery({
    queryKey: ["company", companyId, "linked-projects"],
    queryFn: async () => {
      if (!companyId) return null;

      const { data } = await api.get<CompanyLinkedProjectsResponse>(
        projectEndpoints.GET_PROJECT_LIST,
        {
          params: {
            company_id: companyId,
            page: 1,
            limit: 12,
            sortBy: "updated_at",
            sortOrder: "desc",
          },
        },
      );

      return data;
    },
    enabled: Boolean(companyId),
  });

export const useCreateCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CompanyCreateInput) => {
      const { data } = await api.post<CompanyMutationResponse>(companyEndpoints.CREATE_COMPANY, payload);
      return data;
    },
    onSuccess: (response) => {
      appToast.success(response.message || "Company created successfully");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useUpdateCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
      suppressSuccessToast,
    }: {
      id: string;
      payload: CompanyUpdateInput;
      suppressSuccessToast?: boolean;
    }) => {
      const { data } = await api.patch<CompanyMutationResponse>(companyEndpoints.UPDATE_COMPANY(id), payload);
      return { response: data, suppressSuccessToast };
    },
    onSuccess: ({ response, suppressSuccessToast }, variables) => {
      if (!suppressSuccessToast) {
        if (response.message === "No changes detected") {
          appToast.info(response.message);
        } else {
          appToast.success(response.message || "Company updated successfully");
        }
      }
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: ["company", variables.id] });
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useDeleteCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: string | string[]) => {
      const ids = Array.isArray(input) ? input : [input];
      const { data } = await api.patch<CompanyDeleteResponse>(
        companyEndpoints.BULK_DELETE_COMPANIES,
        { ids },
      );
      return { response: data, ids };
    },
    onSuccess: ({ response, ids }) => {
      appToast.success(
        response.message || (ids.length > 1 ? "Companies deleted successfully" : "Company deleted successfully"),
      );
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      ids.forEach((id) => {
        queryClient.removeQueries({ queryKey: ["company", id] });
        queryClient.removeQueries({ queryKey: ["company", id, "project-summary"] });
        queryClient.removeQueries({ queryKey: ["company", id, "linked-projects"] });
      });
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};
