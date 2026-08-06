/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import type { TaskPriority, TaskStatus } from "@/store/taskSlice";
import appToast from "@/components/common/toast";
import type { Option } from "@/components/common/AsyncSelect";
import { api, getErrorMessage } from "../../api";
import { documentEndpoints, orderEndpoints, projectEndpoints, stageEndpoints, userEndpoints } from "../../endpoints";
import { useAppDispatch } from "@/store/hooks";
import { setProjects } from "@/store/projectSlice";
import { uploadDocumentFile } from "../documentAPI";
import type { CommentAudioPayload } from "@/types/comment";
import { contactEndpoints } from "../../endpoints";
import { formatErrorForToast } from "@/utils/errorFormatter";

export interface ApiProject {
  id: string;
  name: string;
  description: string;
  company_id: string;
  company_name?: string;
  contacts_id: string[];
  state?: string | null;
  city?: string | null;
  stage_id: string;
  is_active: boolean;
  commissioning_date: string;
  assigned_to: string[];
  timeline: {
    start: string;
    end: string;
  };
  priority: string;
  created_at: string;
  created_by: string;
  updated_at: string | null;
  updated_by: string | null;
  files: string | null;
  certificate?: string[] | null;
}

export interface ContactOption {
  value: string;
  label: string;
}

export interface ProjectTypeOption {
  id: string;
  name: string;
  parent_id?: string | null;
}

export interface ProjectOptionItem {
  id: string;
  name: string;
  company_id?: string;
  company_name?: string;
}

export interface ProjectOptionsResponse {
  success: boolean;
  data: ProjectOptionItem[];
  message?: string;
  meta?: {
    pagination?: PaginationMeta;
    requestId?: string;
  };
}

export interface ProjectFileItem {
  file_path: string;
  file_name: string;
  download_url: string;
  uploaded_at?: string | null;
}

export interface ProjectTaskItem {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to?: string | null;
  project_id?: string | null;
  due_date?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  estimated_time?: number | null;
  total_time?: number | null;
  completed_in?: number | null;
  assignee_name?: string | null;
  assignee_email?: string | null;
  created_by?: string | null;
  creator_name?: string | null;
  creator_email?: string | null;
  project_name?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface ProjectTasksResponse {
  success: boolean;
  data: ProjectTaskItem[];
  message?: string;
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext?: boolean;
      hasPrev?: boolean;
    };
    requestId?: string;
  };
}

export interface ProjectImportInput {
  file: File;
  sheet_name?: string;
  dry_run?: boolean;
}

export interface ProjectImportError {
  row?: number;
  row_number?: number;
  field?: string;
  message?: string;
  [key: string]: unknown;
}

export interface ProjectImportResult {
  imported?: number;
  imported_count?: number;
  created?: number;
  updated?: number;
  failed?: number;
  failed_count?: number;
  skipped?: number;
  errors?: ProjectImportError[];
  summary?: Record<string, unknown>;
  [key: string]: unknown;
}

interface ProjectImportResponse {
  success: boolean;
  data: ProjectImportResult;
  message?: string;
  error?: unknown;
  meta?: {
    pagination?: PaginationMeta;
    requestId?: string;
  };
}

export interface ProjectOrderItem {
  id: string;
  order_id: string;
  inventory_id: string | null;
  custom_item_name: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
}

export interface ProjectOrder {
  id: string;
  company_id: string | null;
  company_name: string | null;
  project_id: string | null;
  project_name: string | null;
  po_number: string | null;
  so_code: string | null;
  docket_number: string | null;
  status: string;
  files: string[];
  order_date: string | null;
  expected_dispatch_date: string | null;
  actual_dispatch_date: string | null;
  subtotal_amount: number;
  cgst_percent: number;
  sgst_percent: number;
  cgst_amount: number;
  sgst_amount: number;
  total_order_amount: number;
  created_at: string;
  created_by: string | null;
  created_by_name: string | null;
  updated_at: string | null;
  updated_by: string | null;
  updated_by_name: string | null;
  items: ProjectOrderItem[];
}

export interface ProjectOrdersResponse {
  success?: boolean;
  data?: ProjectOrder[];
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext?: boolean;
      hasPrev?: boolean;
    };
  };
  message?: string;
}

const splitProjectFormData = (formData: FormData) => {
  const payload: Record<string, string | string[]> = {};
  const files: File[] = [];
  const arrayFields = ["contacts_id", "stage_ids", "assigned_to"];

  for (const [key, value] of formData.entries()) {
    if (key === "files") {
      if (value instanceof File) {
        files.push(value);
      }
      continue;
    }

    if (!(value instanceof File)) {
      if (arrayFields.includes(key)) {
        const existing = payload[key];

        if (Array.isArray(existing)) {
          existing.push(value);
        } else if (existing) {
          payload[key] = [existing, value];
        } else {
          payload[key] = [value];
        }

        continue;
      }

      payload[key] = value;
    }
  }

  return { payload, files };
};

export interface GetProjectsResponse {
  success: boolean;
  data: ApiProject[];
  meta: {
    total: number;
    page: number;
    limit: number;
    search: string;
  }
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
}

interface PaginatedMetaResponse {
  pagination?: PaginationMeta;
}

export interface StageProjectItem {
  id: string;
  name: string;
  description?: string;
  company_id?: string;
  company_name?: string;
  stage_id: string;
  stage_name?: string;
  is_active?: boolean;
  commissioning_date?: string | null;
  assigned_to?: Array<{
    id?: string;
    full_name: string;
    designation?: string;
    avatar_url?: string | null;
  }>;
  priority: string;
  created_at: string;
  created_by?: string;
  created_by_name?: string;
  updated_at?: string | null;
  stage_ids?: string[];
  stages?: Array<{ id: string; name: string; order_number: number }>;
}

export interface ProjectsByStageResponse {
  success: boolean;
  data: StageProjectItem[];
  meta?: PaginatedMetaResponse;
  message?: string;
}

export interface ProjectLookupItem {
  id: string;
  name: string;
}

const normalizeQueryText = (value?: string) => {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
};

const projectImportEndpoint = `${projectEndpoints.GET_PROJECT_LIST}import`;

const ensureProjectResponseSuccess = <T extends { success?: boolean; message?: string }>(
  response: T,
  fallbackMessage: string,
) => {
  if (response.success === false) {
    throw new Error(response.message?.trim() || fallbackMessage);
  }

  return response;
};

const buildProjectImportFormData = (input: ProjectImportInput) => {
  const formData = new FormData();
  formData.append("file", input.file);

  if (typeof input.dry_run === "boolean") {
    formData.append("dry_run", String(input.dry_run));
  }

  if (input.sheet_name) {
    formData.append("sheet_name", input.sheet_name);
  }

  return formData;
};

const getProjectImportCounts = (result?: ProjectImportResult | null) => ({
  importedCount: Number(
    result?.imported_count ?? result?.imported ?? result?.created ?? 0,
  ),
  failedCount: Number(result?.failed_count ?? result?.failed ?? 0),
});

const getProjectImportMessagesFromErrorValue = (value: unknown): string[] => {
  if (!value) {
    return [];
  }

  if (typeof value === "string") {
    const message = value.trim();
    return message ? [message] : [];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => getProjectImportMessagesFromErrorValue(item));
  }

  if (typeof value === "object") {
    const record = value as {
      message?: unknown;
      error?: unknown;
      errors?: unknown;
    };

    if ("message" in record) {
      return getProjectImportMessagesFromErrorValue(record.message);
    }

    if ("error" in record) {
      return getProjectImportMessagesFromErrorValue(record.error);
    }

    if ("errors" in record) {
      return getProjectImportMessagesFromErrorValue(record.errors);
    }
  }

  return [];
};

const getProjectImportErrorMessages = (response: ProjectImportResponse) => {
  const result = response.data;

  const errors = [
    ...getProjectImportMessagesFromErrorValue(response.error),
    ...getProjectImportMessagesFromErrorValue(
      (result as ProjectImportResult & { error?: unknown }).error,
    ),
    ...(result?.errors || []),
  ];

  return errors
  .map((err: any) => {
    if (typeof err === "string") return err;

    const row = err?.row_number
    const message = err?.message || err?.error || err?.msg;

    if (row && message) {
      return `Row ${row}: ${message}`;
    }

    return message || JSON.stringify(err);
  })
  .filter((msg, index, all) => all.indexOf(msg) === index);
};

const getProjectImportPrimaryFeedback = (
  response: ProjectImportResponse,
) => {
  const result = response.data;
  const { importedCount, failedCount } = getProjectImportCounts(result);

  if (importedCount > 0 && failedCount === 0) {
    return {
      type: "success" as const,
      message:
        response.message?.trim() ||
        `Imported ${importedCount} project${importedCount === 1 ? "" : "s"} successfully.`,
    };
  }

  if (importedCount > 0 && failedCount > 0) {
    return {
      type: "error" as const,
      message:
        response.message?.trim() ||
        `Imported ${importedCount} project${importedCount === 1 ? "" : "s"}, but ${failedCount} row${failedCount === 1 ? "" : "s"} failed.`,
    };
  }

  if (failedCount > 0) {
    return {
      type: "error" as const,
      message:
        response.message?.trim() ||
        `Import failed for ${failedCount} row${failedCount === 1 ? "" : "s"}.`,
    };
  }

  return {
    type: "success" as const,
    message: response.message?.trim() || "Projects imported successfully.",
  };
};

const showProjectImportErrorToasts = (error: unknown, fallbackMessage: string) => {
  const { mainMessage, parameterMessages } = formatErrorForToast(error);
  const messages = [mainMessage || fallbackMessage, ...parameterMessages]
    .map((message) => message.trim())
    .filter(Boolean)
    .filter((message, index, all) => all.indexOf(message) === index);

  if (messages.length === 0) {
    appToast.error(fallbackMessage);
    return;
  }

  messages.forEach((message, index) => {
    window.setTimeout(() => {
      appToast.error(message);
    }, 140 * index);
  });
};

export const getContactOptions = async (
  search = "",
): Promise<ContactOption[]> => {
  const normalizedSearch = search.trim();
  const { data } = await api.get(contactEndpoints.GET_ALL_CONTACTS, {
    params: {
      search: normalizedSearch,
      contact_type: "organization",
      page: 1,
      limit: normalizedSearch ? 25 : 100,
      sortBy: "name",
      sortOrder: "asc",
    },
  });

  const contacts = Array.isArray(data?.data) ? data.data : [];

  return contacts.map((contact: any) => ({
    value: contact.id,
    label:
      contact.name ||
      [contact.first_name, contact.last_name].filter(Boolean).join(" ").trim() ||
      "Unnamed Contact",
  }));
};

export const getProjectTypeOptions = async (
  search = "",
): Promise<Option[]> => {
  const { data } = await api.get(projectEndpoints.GET_PROJECT_TYPES);
  const projectTypes: ProjectTypeOption[] = Array.isArray(data?.data)
    ? data.data
    : [];
  const normalizedSearch = search.trim().toLowerCase();

  return projectTypes
    .filter((projectType) => {
      if (!normalizedSearch) {
        return true;
      }

      return projectType.name.toLowerCase().includes(normalizedSearch);
    })
    .map((projectType) => ({
      value: projectType.id,
      label: projectType.name,
    }));
};

export const getProjectSubtypeOptions = async (
  projectTypeId: string,
  search = "",
): Promise<Option[]> => {
  if (!projectTypeId) {
    return [];
  }

  const { data } = await api.get(
    projectEndpoints.GET_PROJECT_SUBTYPES(projectTypeId),
  );
  const projectSubtypes: ProjectTypeOption[] = Array.isArray(data?.data)
    ? data.data
    : [];
  const normalizedSearch = search.trim().toLowerCase();

  return projectSubtypes
    .filter((projectSubtype) => {
      if (!normalizedSearch) {
        return true;
      }

      return projectSubtype.name.toLowerCase().includes(normalizedSearch);
    })
    .map((projectSubtype) => ({
      value: projectSubtype.id,
      label: projectSubtype.name,
    }));
};

export const loadProjectStageOptions = async (inputValue = "") => {
  const { data } = await api.get(stageEndpoints.GET_STAGES);
  const stages = Array.isArray(data?.data) ? data.data : [];
  const normalizedSearch = inputValue.trim().toLowerCase();

  return stages
    .filter((stage: any) => {
      if (!normalizedSearch) {
        return true;
      }

      return String(stage?.name ?? "")
        .toLowerCase()
        .includes(normalizedSearch);
    })
    .map((stage: any) => ({
      label: stage.name || "Unnamed Stage",
      value: stage.id,
    }));
};

export const useGetProjectsQuery = ({
  page,
  limit,
  search,
  stageId,
  priority,
  companyId,
  state,
  city,
  acCapacity,
  dcCapacity,
  epc,
  createdBy,
  updatedBy,
  createdPeriod,
  createdAtFrom,
  createdAtTo,
  updatedAtFrom,
  updatedAtTo,
  assignedToIds,
  enabled = true,
}: {
  page: number;
  limit: number;
  search?: string;
  stageId?: string;
  priority?: string;
  companyId?: string;
  state?: string;
  city?: string;
  acCapacity?: string;
  dcCapacity?: string;
  epc?: string;
  createdBy?: string;
  updatedBy?: string;
  createdPeriod?: string;
  createdAtFrom?: string;
  createdAtTo?: string;
  updatedAtFrom?: string;
  updatedAtTo?: string;
  assignedToIds?: string[];
  enabled?: boolean;
}) => {
  const dispatch = useAppDispatch();
  const assignedToKey = assignedToIds?.join(",") ?? "";

  const query = useQuery({
    queryKey: [
      "projects",
      page,
      limit,
      search,
      stageId,
      priority,
      companyId,
      state,
      city,
      acCapacity,
      dcCapacity,
      epc,
      createdBy,
      updatedBy,
      createdPeriod,
      createdAtFrom,
      createdAtTo,
      updatedAtFrom,
      updatedAtTo,
      assignedToKey,
    ],
    queryFn: async () => {
      const filters = {
        search: normalizeQueryText(search),
        stage_id: stageId,
        priority,
        company_id: companyId,
        state: normalizeQueryText(state),
        city: normalizeQueryText(city),
        ac_capacity: normalizeQueryText(acCapacity),
        dc_capacity: normalizeQueryText(dcCapacity),
        epc: normalizeQueryText(epc),
        created_by: createdBy,
        updated_by: updatedBy,
        created_period: createdPeriod,
        created_at_from: createdAtFrom,
        created_at_to: createdAtTo,
        updated_at_from: updatedAtFrom,
        updated_at_to: updatedAtTo,
      };

      if (!assignedToIds?.length) {
        const { data } = await api.get(projectEndpoints.GET_PROJECT_LIST, {
          params: {
            page,
            limit,
            ...filters,
          },
        });

        console.log("API RESPONSE:", data);
        return data;
      }

      if (assignedToIds.length === 1) {
        const { data } = await api.get(projectEndpoints.GET_PROJECT_LIST, {
          params: {
            page,
            limit,
            assigned_to: assignedToIds[0],
            ...filters,
          },
        });

        console.log("API RESPONSE:", data);
        return data;
      }

      const responses = await Promise.all(
        assignedToIds.map((assignedTo) =>
          api.get(projectEndpoints.GET_PROJECT_LIST, {
            params: {
              page: 1,
              limit: 100,
              assigned_to: assignedTo,
              ...filters,
            },
          }),
        ),
      );

      const mergedMap = new Map<string, any>();

      responses.forEach(({ data }) => {
        const projects = Array.isArray(data?.data) ? data.data : [];
        projects.forEach((project: any) => {
          if (!mergedMap.has(project.id)) {
            mergedMap.set(project.id, project);
          }
        });
      });

      const mergedProjects = Array.from(mergedMap.values());
      const total = mergedProjects.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const start = (page - 1) * limit;
      const paginatedProjects = mergedProjects.slice(start, start + limit);

      return {
        success: true,
        data: paginatedProjects,
        meta: {
          pagination: {
            total,
            page,
            limit,
            totalPages,
          },
        },
      };
    },
    enabled,
    placeholderData: (previousData) => previousData,
  });

  useEffect(() => {
    if (query.data?.data) {
      dispatch(setProjects(query.data.data));
    }
  }, [query.data, dispatch]);

  return query;
};

export const useGetProjectLookupQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["projects", "lookup"],
    enabled,
    queryFn: async () => {
      const limit = 100;
      let page = 1;
      let totalPages = 1;
      const projectMap = new Map<string, ProjectLookupItem>();

      do {
        const { data } = await api.get<ProjectsByStageResponse>(projectEndpoints.GET_PROJECT_LIST, {
          params: { page, limit },
        });

        const projects = Array.isArray(data?.data) ? data.data : [];
        projects.forEach((project) => {
          if (!projectMap.has(project.id)) {
            projectMap.set(project.id, {
              id: project.id,
              name: project.name,
            });
          }
        });

        totalPages = data?.meta?.pagination?.totalPages ?? 1;
        page += 1;
      } while (page <= totalPages);

      return Array.from(projectMap.values());
    },
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
};

export const getProjectOptions = async ({
  search = "",
  page = 1,
  limit = 10,
  company_id,
}: {
  search?: string;
  page?: number;
  limit?: number;
  company_id?: string;
} = {}): Promise<Array<Option & { company_id?: string; company_name?: string }>> => {
  const { data } = await api.get<ProjectOptionsResponse>(
    projectEndpoints.GET_PROJECT_OPTIONS,
    {
      params: {
        page,
        limit: Math.min(limit, 10),
        sortBy: "name",
        sortOrder: "asc",
        ...(company_id ? { company_id } : {}),
        ...(normalizeQueryText(search)
          ? { search: normalizeQueryText(search) }
          : {}),
      },
    },
  );

  return (data?.data ?? []).map((project) => ({
    value: project.id,
    label: project.name,
    company_id: project.company_id,
    company_name: project.company_name,
  }));
};

export const useGetProjectOptionsMutation = () =>
  useMutation({
    mutationFn: async ({
      search = "",
      page = 1,
      limit = 10,
      company_id,
    }: {
      search?: string;
      page?: number;
      limit?: number;
      company_id?: string;
    } = {}) => {
      const { data } = await api.get<ProjectOptionsResponse>(
        projectEndpoints.GET_PROJECT_OPTIONS,
        {
          params: {
            page,
            limit: Math.min(limit, 10),
            sortBy: "name",
            sortOrder: "asc",
            ...(company_id ? { company_id } : {}),
            ...(normalizeQueryText(search)
              ? { search: normalizeQueryText(search) }
              : {}),
          },
        },
      );

      return data;
    },
  });

export const useGetProjectOrdersQuery = ({
  projectId,
  page = 1,
  limit = 10,
  search,
  enabled = true,
}: {
  projectId?: string;
  page?: number;
  limit?: number;
  search?: string;
  enabled?: boolean;
}) =>
  useQuery<ProjectOrdersResponse>({
    queryKey: ["project-orders", projectId, page, limit, search],
    queryFn: async () => {
      const { data } = await api.get(orderEndpoints.GET_ORDERS, {
        params: {
          project_id: projectId,
          page,
          limit,
          ...(normalizeQueryText(search) ? { search: normalizeQueryText(search) } : {}),
        },
      });

      return data;
    },
    enabled: enabled && Boolean(projectId),
    placeholderData: (previousData) => previousData,
  });

export const useGetProjectsByStageInfiniteQuery = ({
  stageId,
  limit = 10,
  search,
  priority,
  companyId,
  createdBy,
  updatedBy,
  createdPeriod,
  createdAtFrom,
  createdAtTo,
  updatedAtFrom,
  updatedAtTo,
  assignedToIds,
}: {
  stageId?: string;
  limit?: number;
  search?: string;
  priority?: string;
  companyId?: string;
  createdBy?: string;
  updatedBy?: string;
  createdPeriod?: string;
  createdAtFrom?: string;
  createdAtTo?: string;
  updatedAtFrom?: string;
  updatedAtTo?: string;
  assignedToIds?: string[];
}) => {
  const assignedToKey = assignedToIds?.join(",") ?? "";

  return useInfiniteQuery({
    queryKey: [
      "project-stage-projects",
      stageId,
      limit,
      search,
      priority,
      companyId,
      createdBy,
      updatedBy,
      createdPeriod,
      createdAtFrom,
      createdAtTo,
      updatedAtFrom,
      updatedAtTo,
      assignedToKey,
    ],
    queryFn: async ({ pageParam }) => {
      const filters = {
        search: normalizeQueryText(search),
        priority,
        company_id: companyId,
        created_by: createdBy,
        updated_by: updatedBy,
        created_period: createdPeriod,
        created_at_from: createdAtFrom,
        created_at_to: createdAtTo,
        updated_at_from: updatedAtFrom,
        updated_at_to: updatedAtTo,
      };

      if (!assignedToIds?.length) {
        const { data } = await api.get<ProjectsByStageResponse>(
          projectEndpoints.GET_PROJECTS_BY_STAGE(stageId as string),
          {
            params: {
              page: pageParam,
              limit,
              ...filters,
            },
          },
        );

        return data;
      }

      if (assignedToIds.length === 1) {
        const { data } = await api.get<ProjectsByStageResponse>(
          projectEndpoints.GET_PROJECTS_BY_STAGE(stageId as string),
          {
            params: {
              page: pageParam,
              limit,
              assigned_to: assignedToIds[0],
              ...filters,
            },
          },
        );

        return data;
      }

      const responses = await Promise.all(
        assignedToIds.map((assignedTo) =>
          api.get<ProjectsByStageResponse>(
            projectEndpoints.GET_PROJECTS_BY_STAGE(stageId as string),
            {
              params: {
                page: 1,
                limit: 100,
                assigned_to: assignedTo,
                ...filters,
              },
            },
          ),
        ),
      );

      const mergedMap = new Map<string, StageProjectItem>();

      responses.forEach(({ data }) => {
        const projects = Array.isArray(data?.data) ? data.data : [];
        projects.forEach((project) => {
          if (!mergedMap.has(project.id)) {
            mergedMap.set(project.id, project);
          }
        });
      });

      const mergedProjects = Array.from(mergedMap.values());
      const total = mergedProjects.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const start = (pageParam - 1) * limit;
      const paginatedProjects = mergedProjects.slice(start, start + limit);

      return {
        success: true,
        data: paginatedProjects,
        meta: {
          pagination: {
            total,
            page: pageParam,
            limit,
            totalPages,
            hasNext: pageParam < totalPages,
            hasPrev: pageParam > 1,
          },
        },
      };
    },
    enabled: Boolean(stageId),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const pagination = lastPage?.meta?.pagination;
      if (!pagination) return undefined;
      return pagination.hasNext ? pagination.page + 1 : undefined;
    },
  });
};


export const useCreateProjectMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<ApiProject> | FormData) => {
      if (payload instanceof FormData) {
        const { payload: projectPayload, files } = splitProjectFormData(payload);

        const { data } = await api.post(
          projectEndpoints.CREATE_PROJECT,
          projectPayload
        );

        const projectId = data?.data?.id;

        if (projectId && files.length > 0) {
          await Promise.all(
            files.map((file) =>
              uploadDocumentFile({
                file,
                project_id: projectId,
                usage: "project_file",
              })
            )
          );
        }

        return data;
      }

      const { data } = await api.post(
        projectEndpoints.CREATE_PROJECT,
        payload
      );

      return data;
    },

    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["projects"],
      });

      queryClient.invalidateQueries({
        queryKey: ["project-stage-projects"],
      });

      queryClient.invalidateQueries({
        queryKey: ["project-board"],
      });

      queryClient.invalidateQueries({
        queryKey: ["documents", "list"],
      });

      queryClient.invalidateQueries({
        queryKey: ["companies"],
      });

      const companyId = data?.data?.company_id;
      if (companyId) {
        queryClient.invalidateQueries({
          queryKey: ["company", companyId, "linked-projects"],
        });
        queryClient.invalidateQueries({
          queryKey: ["company", companyId, "project-summary"],
        });
      }
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
      console.log(error)
    },
  });
};


// get project by id
export const useGetProjectByIdQuery = (id?: string) => {
  return useQuery({
    queryKey: ["project", id],
    queryFn: async () => {
      if (!id) return null;

      const { data } = await api.get(
        projectEndpoints.GET_PROJECT_BY_ID(id)
      );

      console.log("GET PROJECT BY ID:", data);
      return data;
    },
    enabled: !!id, // important: only call API when id exists
  });
};

export const useGetProjectFilesQuery = (projectId?: string, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ["project-files", projectId],
    queryFn: async () => {
      if (!projectId) return [];

      const { data } = await api.get<{
        success: boolean;
        data: ProjectFileItem[];
      }>(projectEndpoints.GET_PROJECT_FILES(projectId));

      return data.data;
    },
    enabled: !!projectId && (options?.enabled ?? true),
  });
};

export const useGetProjectTasksQuery = ({
  projectId,
  page = 1,
  limit = 6,
  search,
  status,
  priority,
}: {
  projectId?: string;
  page?: number;
  limit?: number;
  search?: string;
  status?: TaskStatus | "all";
  priority?: TaskPriority;
}, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ["project-tasks", projectId, page, limit, search, status, priority],
    queryFn: async () => {
      if (!projectId) {
        return null;
      }

      const { data } = await api.get<ProjectTasksResponse>("/tasks", {
        params: {
          project_id: projectId,
          page,
          limit,
          ...(search?.trim() ? { search: search.trim() } : {}),
          ...(status && status !== "all" ? { status } : {}),
          ...(priority ? { priority } : {}),
        },
      });

      return data;
    },
    enabled: !!projectId && (options?.enabled ?? true),
    placeholderData: (previousData) => previousData,
  });
};

export const useUploadProjectFileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      file,
    }: {
      projectId: string;
      file: File;
    }) =>
      uploadDocumentFile({
        file,
        project_id: projectId,
        usage: "project_file",
      }),

    onSuccess: (_, variables) => {
      appToast.success("Project file uploaded successfully");

      queryClient.invalidateQueries({
        queryKey: ["project-files", variables.projectId],
      });

      queryClient.invalidateQueries({
        queryKey: ["project", variables.projectId],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
      console.log(error);
    },
  });
};

export const useImportProjectsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ProjectImportInput) => {
      const formData = buildProjectImportFormData(input);
      const { data } = await api.post<ProjectImportResponse>(
        projectImportEndpoint,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );

      return ensureProjectResponseSuccess(data, "Failed to import projects");
    },

    onSuccess: async (data) => {
      const result = data.data;
      const { importedCount } = getProjectImportCounts(result);
      const errorMessages = getProjectImportErrorMessages(data);

      if (errorMessages.length > 0) {
        errorMessages.forEach((message, index) => {
          window.setTimeout(() => {
            appToast.error(message);
          }, 140 * index);
        });
      } else {
        const primaryFeedback = getProjectImportPrimaryFeedback(data);

        window.setTimeout(() => {
          if (primaryFeedback.type === "success") {
            appToast.success(primaryFeedback.message);
          } else {
            appToast.error(primaryFeedback.message);
          }
        }, 0);
      }

      if (importedCount > 0) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ["projects"],
          }),
          queryClient.invalidateQueries({
            queryKey: ["project-stage-projects"],
          }),
        ]);
      }
    },

    onError: (error: unknown) => {
      showProjectImportErrorToasts(error, "Failed to import projects");
    },
  });
};

export const useDeleteActivityFileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      documentId,
    }: {
      activityId: string;
      documentId: string;
    }) => {
      const { data } = await api.delete(
        documentEndpoints.DELETE_DOCUMENT(documentId)
      );

      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Activity file deleted successfully");

      queryClient.invalidateQueries({
        queryKey: ["documents", "list"],
      });

      queryClient.invalidateQueries({
        queryKey: ["activity", variables.activityId],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
      console.log(error);
    },
  });
};


export const useUpdateProjectMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: Record<string, unknown> | FormData;
    }) => {
      if (payload instanceof FormData) {
        const { payload: projectPayload, files } = splitProjectFormData(payload);

        const { data } = await api.put(
          projectEndpoints.UPDATE_PROJECT(id),
          projectPayload
        );

        if (files.length > 0) {
          await Promise.all(
            files.map((file) =>
              uploadDocumentFile({
                file,
                project_id: id,
                usage: "project_file",
              })
            )
          );
        }

        return data;
      }

      const { data } = await api.put(
        projectEndpoints.UPDATE_PROJECT(id),
        payload
      );
      return data;
    },

    onSuccess: () => {
      appToast.success("Project updated successfully");

      queryClient.invalidateQueries({
        queryKey: ["projects"],
      });

      queryClient.invalidateQueries({
        queryKey: ["project"],
      });

      queryClient.invalidateQueries({
        queryKey: ["documents"],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
      console.log(error);
    },
  });
};

export const useDeleteProjectMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ projectId }: { projectId: string }) => {
      const { data } = await api.delete(projectEndpoints.DELETE_PROJECT(projectId));
      return data;
    },

    onSuccess: () => {
      appToast.success("Project deleted successfully");

      queryClient.invalidateQueries({
        queryKey: ["projects"],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
      console.log(error);
    },
  });
};




export const useAssignUsersMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      userIds,
    }: {
      projectId: string;
      userIds: string[];
    }) => {
      const { data } = await api.post(
        projectEndpoints.ASSIGN_USERS(projectId),
        {
          user_ids: userIds,
        }
      );

      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Users assigned successfully");

      // 🔥 refresh project detail
      queryClient.invalidateQueries({
        queryKey: ["project", variables.projectId],
      });

      // 🔥 refresh list page
      queryClient.invalidateQueries({
        queryKey: ["projects"],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
      console.log(error);
    },
  });
};


export const getUsersApi = async (search?: string) => {
  const params: any = {
    page: 1,
    limit: 10,
  };

  // ✅ Only send search if it has value
  if (search && search.trim() !== "") {
    params.search = search;
  }

  const { data } = await api.get(projectEndpoints.GET_ALL_USERS, {
    params,
  });

  console.log(data)

  return data;
};

export const loadUserOptions = async (inputValue: string): Promise<Option[]> => {
  try {
    const data = await getUsersApi(inputValue);

    return data.data.map((user: any) => ({
      label: user.fullName || user.full_name || user.email || "Unknown User",
      value: user.id,
    }));
  } catch (error) {
    console.error("Error fetching users", error);
    return [];
  }
};

export const loadMyReporteesOptions = async (inputValue: string): Promise<Option[]> => {
  try {
    const params: any = { page: 1, limit: 10 };
    if (inputValue.trim()) params.search = inputValue.trim();

    const { data } = await api.get(userEndpoints.GET_MY_REPORTEES, { params });

    return (data?.data ?? []).map((user: any) => ({
      label: user.fullName || user.full_name || "Unknown User",
      value: user.id,
    }));
  } catch (error) {
    console.error("Error fetching reportees", error);
    return [];
  }
};


export const useUnassignUserMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      userId,
    }: {
      projectId: string;
      userId: string;
    }) => {
      const { data } = await api.put(
        projectEndpoints.UNASSIGN_USER(projectId, userId)
      );

      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("User unassigned successfully");

      queryClient.invalidateQueries({
        queryKey: ["project", variables.projectId],
      });

      queryClient.invalidateQueries({
        queryKey: ["projects"],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
      console.log(error);
    },
  });
};


export const useGetProjectTimelineQuery = (projectId?: string) => {
  return useQuery({
    queryKey: ["project-timeline", projectId],
    queryFn: async () => {
      if (!projectId) return null;

      const { data } = await api.get(
        projectEndpoints.GET_PROJECT_TIMELINE(projectId)
      );

      console.log(data, "for stage timeline")

      return data;
    },
    enabled: !!projectId,
  });
};

export const useChangeProjectStageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      stageId,
      stageIds,
      sourceContext,
    }: {
      projectId: string;
      stageId?: string;
      stageIds?: string[];
      sourceContext?: Record<string, any>;
    }) => {
      const payload: Record<string, any> = {};
      if (stageId) payload.stage_id = stageId;
      if (stageIds) payload.stage_ids = stageIds;
      if (sourceContext) payload.source_context = sourceContext;

      const { data } = await api.put(
        projectEndpoints.UPDATE_PROJECT_STAGE(projectId),
        payload
      );

      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Stage updated successfully");

      queryClient.invalidateQueries({
        queryKey: ["project-timeline", variables.projectId],
      });

      queryClient.invalidateQueries({
        queryKey: ["project", variables.projectId],
      });

      queryClient.invalidateQueries({
        queryKey: ["projects"],
      });

      queryClient.invalidateQueries({
        queryKey: ["project-stage-projects"],
      });

      queryClient.invalidateQueries({
        queryKey: ["project-board"],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useUpdateProjectStageMutation = useChangeProjectStageMutation;

export const useReopenProjectStageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      stageId,
      reason,
    }: {
      projectId: string;
      stageId: string;
      reason: string;
    }) => {
      const { data } = await api.post(
        projectEndpoints.REOPEN_PROJECT_STAGE(projectId),
        { stageId, reason }
      );

      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Stage reopened successfully");

      queryClient.invalidateQueries({
        queryKey: ["project-timeline", variables.projectId],
      });

      queryClient.invalidateQueries({
        queryKey: ["project", variables.projectId],
      });

      queryClient.invalidateQueries({
        queryKey: ["projects"],
      });

      queryClient.invalidateQueries({
        queryKey: ["project-stage-projects"],
      });

      queryClient.invalidateQueries({
        queryKey: ["project-board"],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useUpdateActivityStageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      activityId,
      stageId,
    }: {
      activityId: string;
      stageId: string;
    }) => {
      const { data } = await api.patch(
        projectEndpoints.UPDATE_ACTIVITY_STAGE(activityId),
        {
          new_stage_id: stageId,
        }
      );

      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Project stage updated through activity successfully");

      queryClient.invalidateQueries({
        queryKey: ["activity", variables.activityId],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};


// activity ---

export const useCreateActivityMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      payload,
      files,
    }: {
      projectId: string;
      payload: FormData;
      files?: File[];
    }) => {
      const { data } = await api.post(
        projectEndpoints.CREATE_ACTIVITY(projectId),
        payload
      );

      const activityId = data?.data?.id;
      if (activityId && files && files.length > 0) {
        await Promise.all(
          files.map((file) =>
            uploadDocumentFile({ file, activities_id: activityId })
          )
        );
      }

      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Activity created successfully");

      queryClient.invalidateQueries({
        queryKey: ["activities", variables.projectId],
      });

      queryClient.invalidateQueries({
        queryKey: ["project-timeline", variables.projectId],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
      console.log(error);
    },
  });
};


export const useUpdateProjectTimelineMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      payload,
    }: {
      projectId: string;
      payload: any[];
    }) => {
      const { data } = await api.put(
        projectEndpoints.UPDATE_STAGE_PLANS(projectId), // ✅ NEW ENDPOINT
        {
          stages: payload, // ✅ REQUIRED FORMAT
        }
      );

      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Timeline updated successfully");

      queryClient.invalidateQueries({
        queryKey: ["project-timeline", variables.projectId],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
      console.log(error);
    },
  });
};


// ================= GET ACTIVITIES =================

export const useGetActivitiesQuery = ({
  projectId,
  page,
  limit,
  search,
  createdBy,
}: {
  projectId: string;
  page: number;
  limit: number;
  search?: string;
  createdBy?: string;
}, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: [
      "activities",
      projectId,
      page,
      limit,
      search,
      createdBy,
    ],
    queryFn: async () => {
      const { data } = await api.get(
        `/projects/${projectId}/activities`,
        {
          params: {
            page,
            limit,
            search,
            created_by: createdBy,
          },
        }
      );

      return data;
    },
    enabled: !!projectId && (options?.enabled ?? true),
    placeholderData: (previousData) => previousData,
  });
};

// ================= GET ACTIVITY BY ID =================

export const useGetActivityByIdQuery = (id?: string) => {
  return useQuery({
    queryKey: ["activity", id],
    queryFn: async () => {
      if (!id) return null;

      const { data } = await api.get(
        `/activities/${id}`
      );

      return data;
    },
    enabled: !!id,
  });
};

// for comments

export const useGetCommentsQuery = ({
  entity_name = "activity",
  entity_id,
  page,
  limit,
}: {
  entity_name?: "activity" | "ticket" | "announcement" | "follow_up" | "task";
  entity_id: string;
  page: number;
  limit: number;
}) => {
  return useQuery({
    queryKey: ["comments", entity_name, entity_id, page],
    queryFn: async () => {
      try {
        const { data } = await api.get("/comments", {
          params: {
            entity_name,
            entity_id,
            page,
            limit,
            sortBy: "created_at",
            sortOrder: "desc",
          },
        });

        return data;
      } catch (error) {
        const { mainMessage, parameterMessages } = formatErrorForToast(error);
        appToast.error(mainMessage, parameterMessages[0]);
        throw error;
      }
    },
    enabled: !!entity_id,
    placeholderData: (previousData) => previousData,
    retry: false,
  });
};


export const useCreateCommentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      entity_name = "activity",
      entity_id,
      comment,
      audio,
      files,
    }: {
      entity_name?: "activity" | "ticket" | "announcement" | "follow_up" | "task";
      entity_id: string;
      comment?: string;
      audio?: CommentAudioPayload | null;
      files?: string[] | null;
    }) => {
      const { data } = await api.post("/comments", {
        entity_name,
        entity_id,
        comment,
        audio,
        files,
      });

      return data;
    },

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["comments", variables.entity_name ?? "activity", variables.entity_id],
      });
    },

    onError: (error: unknown) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      appToast.error(mainMessage, parameterMessages[0]);
    },
  });
};


export const useUpdateCommentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      comment,
    }: {
      id: string;
      comment: string;
    }) => {
      const { data } = await api.patch(`/comments/${id}`, {
        comment,
      });

      return data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["comments"],
      });
    },

    onError: (error: unknown) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      appToast.error(mainMessage, parameterMessages[0]);
    },
  });
};


// ================= UPDATE ACTIVITY =================

export const useUpdateActivityMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: any;
    }) => {
      const { data } = await api.patch(`/activities/${id}`, payload);
      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Activity updated");

      queryClient.invalidateQueries({
        queryKey: ["activity", variables.id],
      });

      queryClient.invalidateQueries({
        queryKey: ["activities"],
      });

      queryClient.invalidateQueries({
        queryKey: ["project-timeline"],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};


export const useUpdateActivityStatusMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: string;
    }) => {
      const { data } = await api.patch(
        `/activities/${id}/status`,
        { status }
      );
      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Status updated");

      queryClient.invalidateQueries({
        queryKey: ["activity", variables.id],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useAssignActivityMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      activityId,
      assigned_to,
    }: {
      activityId: string;
      assigned_to: string;
    }) => {
      const { data } = await api.patch(
        projectEndpoints.ASSIGN_ACTIVITY(activityId),
        { assigned_to }
      );
      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Activity assigned successfully");

      queryClient.invalidateQueries({
        queryKey: ["activity", variables.activityId],
      });
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};


// delete activity
// ================= DELETE ACTIVITIES =================

export const useDeleteActivitiesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      activityIds,
    }: {
      activityIds: string[];
      projectId?: string;
    }) => {
      const { data } = await api.delete("/activities", {
        data: { activityIds }, // ⚠️ axios delete body
      });

      return data;
    },

    onSuccess: (_, variables) => {
      appToast.success("Activity deleted successfully");

      // refresh activities list
      queryClient.invalidateQueries({
        queryKey: ["activities"],
      });

      if (variables.projectId) {
        queryClient.invalidateQueries({
          queryKey: ["activities", variables.projectId],
        });
      }
    },

    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};
