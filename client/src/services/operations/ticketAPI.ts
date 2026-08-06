import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
  type UseMutationResult,
} from "@tanstack/react-query";
import { api, getErrorMessage } from "../api";
import { ticketEndpoints, userEndpoints } from "../endpoints";
import { uploadDocumentFile } from "./documentAPI";
import type { GetUsersResponse, User } from "@/types/user";
import type { Option } from "@/components/common/AsyncSelect";
import appToast from "@/components/common/toast";
import { formatErrorForToast } from "@/utils/errorFormatter";
import { store } from "@/store";
import { addNotification } from "@/store/notificationSlice";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    pagination?: {
      page?: number;
      limit?: number;
      total?: number;
      totalPages?: number;
      hasNext?: boolean;
      hasPrev?: boolean;
    };
    statusCounts?: Record<string, number>;
  };
}

export type TicketPriority = "low" | "medium" | "high" | "urgent";

export type TicketStatus =
  | "open"
  | "in_progress"
  | "on_hold"
  | "resolved"
  | "closed";

export type TicketStatusCounts = Record<TicketStatus, number>;

export type DepartmentEnum =
  | "sales"
  | "installation"
  | "technical"
  | "after_sales_support"
  | "account_finance"
  | "management"
  | "other";

export interface TicketStatusHistory {
  reason:                    string | null;
  to_status:                 string;
  changed_at:                string;
  changed_by:                string;
  from_status:               string | null;
  changed_by_name:           string;
  stayed_in_status_seconds?: number;
  stayed_in_status_human?:   string;
}

export interface TicketStatusMetrics {
  status_durations_seconds:   Record<string, number>;
  status_durations_human:     Record<string, string>;
  on_hold_seconds:            number;
  on_hold_human:              string;
  current_status_age_seconds: number;
  current_status_age_human:   string;
  total_resolution_seconds:   number;
  total_resolution_human:     string;
  active_resolution_seconds:  number;
  active_resolution_human:    string;
}

export interface TicketHistoryData {
  history:        TicketStatusHistory[];
  status_metrics: TicketStatusMetrics;
}

export interface Ticket {
  id:              string;
  ticket_number:   string;
  title:           string;
  description:     string;
  status:          TicketStatus;
  priority:        TicketPriority;
  department:      DepartmentEnum;
  created_by:      string;
  created_by_name: string;
  updated_by?:     string | null;
  updated_by_name?: string | null;
  updated_by_email?: string | null;
  assigned_to:     string;
  assignee_name:   string;
  assignee_email:  string;
  project_id:      string | null;
  project_name:    string | null;
  due_date:        string | null;
  attachments:     string[];
  status_history:  TicketStatusHistory[];
  created_at:      string;
  updated_at:      string;
  resolved_at:     string | null;
  closed_at:       string | null;
}

export interface CreateTicketPayload {
  title:        string;
  description:  string;
  priority:     TicketPriority;
  department:   DepartmentEnum;
  project_id:   string;
  due_date?:    string;
  attachments?: File[];
}

export interface UpdateTicketPayload {
  title?:       string;
  description?: string;
  priority?:    TicketPriority;
  department?:  DepartmentEnum;
  project_id?:  string;
  due_date?:    string;
  attachments?: string[];
}

export interface UpdateTicketStatusPayload {
  status:         TicketStatus;
  status_reason?: string;
}

export interface BulkDeletePayload {
  ticketIds: string[];
}

export interface BulkUpdateStatusPayload {
  ticketIds:      string[];
  status:         TicketStatus;
  status_reason?: string;
}

export interface TicketFilterParams {
  page?:        number;
  limit?:       number;
  status?:      TicketStatus;
  priority?:    TicketPriority;
  department?:  DepartmentEnum;
  project_id?:  string;
  project_name?: string;
  assigned_to?: string;
  created_by?:  string;
  updated_by?:  string;
  due_date?:    string;
  due_from?:    string;
  due_to?:      string;
  created_from?: string;
  created_to?:   string;
  updated_at?:   string;
  has_feedback?: boolean;
  overdue?:     boolean;
  unassigned?:  boolean;
  sortBy?:      "created_at" | "updated_at" | "due_date" | "title" | "status" | "priority" | "department";
  sortOrder?:   "asc" | "desc";
  search?:      string;
}

export interface Project {
  id:   string;
  name: string;
}

export interface TicketUserOption {
  id: string;
  label: string;
  email?: string;
}

export const DEPARTMENT_OPTIONS = [
  { label: "Sales",               value: "sales"               },
  { label: "Installation",        value: "installation"        },
  { label: "Technical",           value: "technical"           },
  { label: "After Sales Support", value: "after_sales_support" },
  { label: "Account Finance",     value: "account_finance"     },
  { label: "Management",          value: "management"          },
  { label: "Other",               value: "other"               },
] as const;

export const DEPARTMENT_LABEL: Record<DepartmentEnum, string> = {
  sales:               "Sales",
  installation:        "Installation",
  technical:           "Technical",
  after_sales_support: "After Sales Support",
  account_finance:     "Account Finance",
  management:          "Management",
  other:               "Other",
};

export type TicketResponse        = ApiResponse<Ticket>;
export type TicketsListResponse   = ApiResponse<Ticket[]>;
export type TicketHistoryResponse  = ApiResponse<TicketHistoryData>;
export type TicketsPaginatedResponse = ApiResponse<{ tickets: Ticket[]; total: number }>;
type TicketListPayload = Ticket[] | { tickets?: Ticket[]; total?: number };
export interface TicketsPaginatedData {
  tickets: Ticket[];
  total: number;
  statusCounts: TicketStatusCounts;
  pagination?: NonNullable<ApiResponse<TicketListPayload>["meta"]>["pagination"];
}

export type BulkDeleteResponse = ApiResponse<{
  requested: number;
  deleted:   number;
  failed:    string[];
}>;

export type BulkUpdateResponse = ApiResponse<{
  requested: number;
  updated:   number;
  failed:    string[];
}>;

// ─────────────────────────────────────────────────────────────────────────────
// QUERY KEYS
// ─────────────────────────────────────────────────────────────────────────────

export const ticketKeys = {
  all:     ["tickets"] as const,
  filter:  (params: TicketFilterParams) => ["tickets", "filter", params] as const,
  detail:  (id: string)                 => ["tickets", id] as const,
  history:    (id: string)                 => ["tickets", id, "history"] as const,
  paginated:  (params: TicketFilterParams) => ["tickets", "paginated", params] as const,
  paginatedInfinite: (params: TicketFilterParams) => ["tickets", "paginated", "infinite", params] as const,
  projectPaginated: (params: TicketFilterParams) => ["tickets", "project", "paginated", params] as const,
};

export const dropdownKeys = {
  projects: ["projects", "completed"] as const,
  users: ["tickets", "users"] as const,
};

// ─────────────────────────────────────────────────────────────────────────────
// TOAST OPTIONS
// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// INTERNAL HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function hasActiveFilters(filters: TicketFilterParams): boolean {
  return Object.values(filters).some(
    (v) => v !== undefined && v !== null && v !== ""
  );
}

function createEmptyTicketStatusCounts(): TicketStatusCounts {
  return {
    open: 0,
    in_progress: 0,
    on_hold: 0,
    resolved: 0,
    closed: 0,
  };
}

function normalizeTicketStatusCounts(
  statusCounts?: Record<string, number>,
): TicketStatusCounts {
  const normalized = createEmptyTicketStatusCounts();

  if (!statusCounts) return normalized;

  (Object.keys(normalized) as TicketStatus[]).forEach((status) => {
    normalized[status] = Number(statusCounts[status] ?? 0);
  });

  return normalized;
}

function normalizeTicketListResponse(
  response: ApiResponse<TicketListPayload>,
): TicketsPaginatedData {
  const payload = response.data;
  const rows = Array.isArray(payload) ? payload : (payload?.tickets ?? []);
  const totalFromMeta = response.meta?.pagination?.total;
  const totalFromPayload = Array.isArray(payload) ? payload.length : (payload?.total ?? rows.length);

  return {
    tickets: rows,
    total: totalFromMeta ?? totalFromPayload,
    statusCounts: normalizeTicketStatusCounts(response.meta?.statusCounts),
    pagination: response.meta?.pagination,
  };
}

function showTicketErrorToast(error: unknown, fallbackMessage: string) {
  const { mainMessage, parameterMessages } = formatErrorForToast(error);
  const primaryMessage = mainMessage || fallbackMessage;
  appToast.error(primaryMessage);

  parameterMessages
    .filter((message) => Boolean(message) && message !== primaryMessage)
    .slice(0, 3)
    .forEach((message, index) => {
      window.setTimeout(() => appToast.error(message), 140 * (index + 1));
    });
}

function showTicketSuccessToast(message: string | undefined, fallbackMessage: string) {
  appToast.success(message || fallbackMessage);
}

function pushTicketNotification(title: string, body: string, data?: Record<string, unknown>) {
  store.dispatch(addNotification({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    body,
    data: data ?? {},
    read_at: null,
    created_at: new Date().toISOString(),
  }));
}

// ─────────────────────────────────────────────────────────────────────────────
// QUERIES
// ─────────────────────────────────────────────────────────────────────────────

export const useTicketsQuery = (
  filters: TicketFilterParams = {}
): UseQueryResult<Ticket[]> => {
  const active = hasActiveFilters(filters);
  return useQuery({
    queryKey:             active ? ticketKeys.filter(filters) : ticketKeys.all,
    staleTime:            30 * 1000,
    refetchOnWindowFocus: true,
    retry:                2,
    placeholderData:      (prev: Ticket[] | undefined) => prev,
    queryFn: async () => {
      const { data } = await api.get<TicketsListResponse>(
        ticketEndpoints.GET_ALL_TICKETS,
        active ? { params: filters } : undefined
      );
      return data.data ?? [];
    },
  });
};

export const useTicketsPaginatedQuery = (
  filters: TicketFilterParams = {},
  cacheScope = "anonymous",
  options?: { enabled?: boolean },
): UseQueryResult<TicketsPaginatedData> => {
  return useQuery({
    queryKey:             [...ticketKeys.paginated(filters), cacheScope],
    enabled: options?.enabled ?? true,
    staleTime:            30 * 1000,
    refetchOnWindowFocus: true,
    retry:                2,
    placeholderData:      (prev: TicketsPaginatedData | undefined) => prev,
    queryFn: async () => {
      const { data } = await api.get<TicketsPaginatedResponse>(
        ticketEndpoints.GET_ALL_TICKETS,
        { params: filters }
      );
      return normalizeTicketListResponse(data as ApiResponse<TicketListPayload>);
    },
  });
};

export const useInfiniteTicketsPaginatedQuery = (
  filters: TicketFilterParams = {},
  cacheScope = "anonymous",
  options?: { enabled?: boolean },
) => {
  const { page: _page, ...baseFilters } = filters;

  return useInfiniteQuery({
    queryKey: [...ticketKeys.paginatedInfinite(baseFilters), cacheScope],
    enabled: options?.enabled ?? true,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
    retry: 2,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get<TicketsPaginatedResponse>(
        ticketEndpoints.GET_ALL_TICKETS,
        {
          params: {
            ...baseFilters,
            page: pageParam as number,
          },
        },
      );
      return normalizeTicketListResponse(data as ApiResponse<TicketListPayload>);
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.pagination?.hasNext || !lastPage.pagination.page) return undefined;
      return lastPage.pagination.page + 1;
    },
  });
};

export const useProjectTicketsPaginatedQuery = (
  filters: TicketFilterParams = {},
  options?: { enabled?: boolean }
): UseQueryResult<TicketsPaginatedData> => {
  return useQuery({
    queryKey: ticketKeys.projectPaginated(filters),
    enabled: Boolean(filters.project_id) && (options?.enabled ?? true),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
    retry: 2,
    placeholderData: (prev: TicketsPaginatedData | undefined) => prev,
    queryFn: async () => {
      const { data } = await api.get<TicketsPaginatedResponse>(
        ticketEndpoints.GET_ALL_TICKETS,
        { params: filters }
      );
      return normalizeTicketListResponse(data as ApiResponse<TicketListPayload>);
    },
  });
};

export const useTicketByIdQuery = (id: string): UseQueryResult<Ticket> => {
  return useQuery({
    queryKey:  ticketKeys.detail(id),
    enabled:   !!id,
    staleTime: 30 * 1000,
    retry:     2,
    queryFn: async () => {
      const { data } = await api.get<TicketResponse>(
        ticketEndpoints.GET_TICKET_BY_ID(id)
      );
      return data.data;
    },
  });
};

export const useTicketHistoryQuery = (
  id: string,
  enabled: boolean
): UseQueryResult<TicketHistoryData> => {
  return useQuery({
    queryKey:  ticketKeys.history(id),
    enabled:   !!id && enabled,
    staleTime: 60 * 1000,
    retry:     1,
    queryFn: async () => {
      const { data } = await api.get<TicketHistoryResponse>(
        ticketEndpoints.GET_TICKET_HISTORY(id)
      );
      return data.data;
    },
  });
};

export const useCompletedProjectsQuery = (
  enabled = true,
): UseQueryResult<Project[]> => {
  return useQuery({
    queryKey:  dropdownKeys.projects,
    staleTime: 5 * 60 * 1000,
    retry:     2,
    enabled,
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Project[]>>(
        ticketEndpoints.GET_PROJECT_OPTIONS,
        {
          params: {
            page: 1,
            limit: 10,
            sortBy: "name",
            sortOrder: "asc",
          },
        },
      );
      return data.data;
    },
  });
};

export const useTicketUsersQuery = (
  limit = 100,
  enabled = true,
): UseQueryResult<TicketUserOption[]> => {
  return useQuery({
    queryKey: [...dropdownKeys.users, limit],
    staleTime: 5 * 60 * 1000,
    retry: 2,
    enabled,
    queryFn: async () => {
      const { data } = await api.get<GetUsersResponse>(
        userEndpoints.GET_USER_LIST,
        { params: { page: 1, limit } },
      );

      return (data.data ?? []).map((user: User) => ({
        id: user.id,
        label: user.fullName || user.email,
        email: user.email,
      }));
    },
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS
// ─────────────────────────────────────────────────────────────────────────────

export const useCreateTicketMutation = (): UseMutationResult<
  Ticket, unknown, CreateTicketPayload
> => {
  const queryClient = useQueryClient();
  return useMutation({
    retry: 0,
    mutationFn: async (payload: CreateTicketPayload) => {
      const { attachments, ...rest } = payload;
      const { data } = await api.post<TicketResponse>(
        ticketEndpoints.CREATE_TICKET,
        { ...rest, attachments: [] }
      );
      const createdTicket = data.data;

      if (attachments?.length) {
        await Promise.all(
          attachments.map((file) =>
            uploadDocumentFile({
              file,
              ticket_id: createdTicket.id,
            }),
          ),
        );
      }

      const { data: refreshedTicket } = await api.get<TicketResponse>(
        ticketEndpoints.GET_TICKET_BY_ID(createdTicket.id),
      );

      return refreshedTicket.data;
    },
    onSuccess: (createdTicket) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      queryClient.setQueryData(ticketKeys.detail(createdTicket.id), createdTicket);
      showTicketSuccessToast("Ticket created successfully", "Ticket created successfully");
    },
    onError: (error: unknown) => showTicketErrorToast(error, getErrorMessage(error)),
  });
};

export const useUpdateTicketMutation = (): UseMutationResult<
  Ticket, unknown, { id: string; payload: UpdateTicketPayload }
> => {
  const queryClient = useQueryClient();
  return useMutation({
    retry: 0,
    mutationFn: async ({ id, payload }) => {
      const { data } = await api.patch<TicketResponse>(
        ticketEndpoints.UPDATE_TICKET(id), payload
      );
      return data.data;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      queryClient.invalidateQueries({ queryKey: ticketKeys.detail(updated.id) });
      showTicketSuccessToast("Ticket updated successfully", "Ticket updated successfully");
    },
    onError: (error: unknown) => showTicketErrorToast(error, getErrorMessage(error)),
  });
};

export const useUpdateTicketStatusMutation = (): UseMutationResult<
  { ticket: Ticket; message?: string }, unknown, { id: string; payload: UpdateTicketStatusPayload }
> => {
  const queryClient = useQueryClient();
  return useMutation({
    retry: 0,
    mutationFn: async ({ id, payload }) => {
      const { data } = await api.patch<TicketResponse>(
        ticketEndpoints.UPDATE_TICKET(id), payload
      );
      return {
        ticket: data.data,
        message: data.message,
      };
    },
    onSuccess: ({ ticket: updated, message }) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      queryClient.invalidateQueries({ queryKey: ticketKeys.detail(updated.id) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.history(updated.id) });
      const successMessage = message || "Ticket status updated successfully";
      showTicketSuccessToast(successMessage, "Ticket status updated successfully");
      pushTicketNotification("Ticket Status Updated", successMessage, {
        ticketId: updated.id,
        ticketStatus: updated.status,
      });
    },
    onError: (error: unknown) => showTicketErrorToast(error, getErrorMessage(error)),
  });
};

export const useDeleteTicketMutation = (): UseMutationResult<
  void, unknown, string
> => {
  const queryClient = useQueryClient();
  return useMutation({
    retry: 0,
    mutationFn: async (id: string) => {
      await api.delete(ticketEndpoints.DELETE_TICKET(id));
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      queryClient.removeQueries({ queryKey: ticketKeys.detail(id) });
      queryClient.removeQueries({ queryKey: ticketKeys.history(id) });
      showTicketSuccessToast("Ticket deleted successfully", "Ticket deleted successfully");
    },
    onError: (error: unknown) => showTicketErrorToast(error, getErrorMessage(error)),
  });
};

export const useBulkDeleteTicketsMutation = (): UseMutationResult<
  BulkDeleteResponse["data"], unknown, BulkDeletePayload
> => {
  const queryClient = useQueryClient();
  return useMutation({
    retry: 0,
    mutationFn: async (payload: BulkDeletePayload) => {
      const { data } = await api.post<BulkDeleteResponse>(
        ticketEndpoints.BULK_DELETE, payload
      );
      return data.data;
    },
    onSuccess: (result, { ticketIds }) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      ticketIds.forEach((id) =>
        queryClient.removeQueries({ queryKey: ticketKeys.detail(id) })
      );
      showTicketSuccessToast(`${result.deleted} ticket(s) deleted`, "Tickets deleted successfully");
    },
    onError: (error: unknown) => showTicketErrorToast(error, getErrorMessage(error)),
  });
};

export const useBulkUpdateStatusMutation = (): UseMutationResult<
  BulkUpdateResponse["data"], unknown, BulkUpdateStatusPayload
> => {
  const queryClient = useQueryClient();
  return useMutation({
    retry: 0,
    mutationFn: async (payload: BulkUpdateStatusPayload) => {
      const { data } = await api.post<BulkUpdateResponse>(
        ticketEndpoints.BULK_UPDATE, payload
      );
      return data.data;
    },
    onSuccess: (result, { ticketIds }) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      ticketIds.forEach((id) =>
        queryClient.invalidateQueries({ queryKey: ticketKeys.detail(id) })
      );
      const successMessage = `${result.updated} ticket(s) updated`;
      showTicketSuccessToast(successMessage, "Tickets updated successfully");
      pushTicketNotification("Tickets Updated", successMessage, { ticketIds });
    },
    onError: (error: unknown) => showTicketErrorToast(error, getErrorMessage(error)),
  });
};

// ticketAPI.ts – add near other helper functions

export const fetchUserOptions = async (inputValue: string): Promise<Option[]> => {
  const { data } = await api.get<ApiResponse<User[]>>(userEndpoints.GET_USER_LIST, {
    params: {
      search: inputValue || undefined,
      limit: 20,
    },
  });
  return (data.data || []).map((user) => ({
    value: user.id,
    label: user.fullName || user.email,
  }));
};

export const fetchProjectOptions = async (inputValue: string): Promise<Option[]> => {
  const { data } = await api.get<ApiResponse<Project[]>>(ticketEndpoints.GET_PROJECT_OPTIONS, {
    params: {
      search: inputValue || undefined,
      limit: 10,
      sortBy: "name",
      sortOrder: "asc",
    },
  });
  return (data.data || []).map((project) => ({
    value: project.id,
    label: project.name,
  }));
};

export const useReassignTicketMutation = (): UseMutationResult<
  Ticket, unknown, { id: string; assigned_to: string }
> => {
  const queryClient = useQueryClient();
  return useMutation({
    retry: 0,
    mutationFn: async ({ id, assigned_to }) => {
      const { data } = await api.patch<TicketResponse>(
        ticketEndpoints.REASSIGN_TICKET(id),
        { assigned_to }
      );
      return data.data;
    },
    onSuccess: ({ id }) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      queryClient.invalidateQueries({ queryKey: ticketKeys.detail(id) });
      showTicketSuccessToast("Ticket reassigned successfully", "Ticket reassigned successfully");
    },
    onError: (error: unknown) => showTicketErrorToast(error, getErrorMessage(error)),
  });
};
