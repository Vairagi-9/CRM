import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import appToast from "@/components/common/toast";
import { api, getErrorMessage } from "../../api";
import { reportEndpoints, salesReportEndpoints } from "../../endpoints";

const REPORT_QUERY_STALE_TIME = 60 * 1000;

const shouldRetryReportQuery = (failureCount: number, error: unknown) => {
  const status =
    error && typeof error === "object" && "response" in error
      ? (error as { response?: { status?: number } }).response?.status
      : undefined;

  if (status === 401 || status === 403 || status === 429) {
    return false;
  }

  return failureCount < 1;
};

const getReportQueryOptions = (enabled: boolean) => ({
  enabled,
  retry: shouldRetryReportQuery,
  staleTime: REPORT_QUERY_STALE_TIME,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
});

export interface ReportTargetPeriod {
  id: string;
  report_name: string;
  report_year: string;
  period_type: "year" | "quarter" | "month";
  quarter_number: number | null;
  month_number: number | null;
  month_name: string | null;
  start_date: string | null;
  end_date: string | null;
  target_amount: number;
  parent_id: string | null;
  is_active: boolean;
  is_expired?: boolean;
  is_current_period?: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface ReportQuarter extends ReportTargetPeriod {
  months: ReportMonth[];
}

export interface ReportMonth extends ReportTargetPeriod {
  achieved_amount?: number;
  order_count?: number;
  order_total_amount?: number;
  invoice_count?: number;
  order_invoices?: Array<{
    order_id: string | null;
    po_number: string | null;
    project_id: string | null;
    project_name: string | null;
    order_date: string | null;
    total_order_amount: number;
    invoices: Array<{
      invoice_id: string | null;
      pi_number: string | null;
      invoice_date: string | null;
      status: string | null;
      remaining_percent: number;
    }>;
  }>;
  variance_amount?: number;
  remaining_amount?: number;
  remaining_percent?: number;
  achievement_percent?: number;
  status?: "ahead" | "behind" | "achieved" | "in_progress";
}

export interface ReportTargetTree extends ReportTargetPeriod {
  quarters: ReportQuarter[];
  months: ReportMonth[];
}

export interface ReportListResponse {
  success: boolean;
  data: ReportTargetPeriod[];
  message?: string;
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    requestId?: string;
  };
}

export interface ReportTargetResponse {
  success: boolean;
  data: ReportTargetTree;
  message?: string;
}

export interface ReportAchievementResponse {
  success: boolean;
  data: {
    year: ReportTargetTree & {
      achieved_amount: number;
      variance_amount: number;
      remaining_amount?: number;
      remaining_percent?: number;
      achievement_percent: number;
      status: "ahead" | "behind" | "achieved" | "in_progress";
    };
    quarters: Array<ReportQuarter & {
      achieved_amount: number;
      variance_amount: number;
      remaining_amount?: number;
      remaining_percent?: number;
      achievement_percent: number;
      status: "ahead" | "behind" | "achieved" | "in_progress";
    }>;
    months: Array<ReportMonth>;
  };
  message?: string;
}

export interface ReportDashboardResponse {
  success: boolean;
  data: {
    target: {
      target_amount: number;
      achieved_amount: number;
      remaining_amount: number;
      variance_amount: number;
      achievement_percent: number;
      status: "ahead" | "behind" | "achieved" | "in_progress";
    };
    kpis: {
      target_amount: number;
      achieved_amount: number;
      remaining_amount: number;
      variance_amount: number;
      achievement_percent: number;
      status: "ahead" | "behind" | "achieved" | "in_progress";
    };
    current_month: ReportMonth | null;
    current_quarter: (ReportQuarter & {
      achieved_amount: number;
      variance_amount: number;
      remaining_amount?: number;
      remaining_percent?: number;
      achievement_percent: number;
      status: "ahead" | "behind" | "achieved" | "in_progress";
    }) | null;
    best_month: ReportMonth | null;
    worst_month: ReportMonth | null;
    monthwise_revenue: Array<{
      month_number: number;
      month_name: string;
      month_start: string;
      revenue: number;
      target_amount: number;
      achievement_percent: number;
      status: "ahead" | "behind" | "achieved" | "in_progress";
    }>;
    quarterwise_summary: Array<ReportQuarter & {
      achieved_amount: number;
      variance_amount: number;
      remaining_amount?: number;
      remaining_percent?: number;
      achievement_percent: number;
      status: "ahead" | "behind" | "achieved" | "in_progress";
    }>;
  };
  message?: string;
}

export interface ReportProjectSummaryRow {
  project_id: string;
  project_name: string;
  order_total: string;
  invoice_total: string;
  remaining_amount: string;
  remaining_percent?: string;
  achievement_percent: string;
  status: "not_started" | "in_progress" | "completed";
}

export interface ReportProjectSummaryResponse {
  success: boolean;
  data: {
    target: ReportTargetPeriod;
    projects: ReportProjectSummaryRow[];
  };
  message?: string;
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    requestId?: string;
  };
}

export interface ReportExportResponse {
  success: boolean;
  data: {
    target: ReportTargetPeriod;
    achievement: ReportAchievementResponse["data"];
    projects: ReportProjectSummaryRow[];
  };
  message?: string;
}

export interface ReportProjectExportResponse {
  success: boolean;
  data: {
    target: ReportTargetPeriod;
    projects: ReportProjectSummaryRow[];
  };
  message?: string;
}

export const useGetReportProjectExportQuery = (
  id?: string,
  params?: {
    search?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    status?: string;
    minAchievementPercent?: number;
    maxAchievementPercent?: number;
  },
) =>
  useQuery({
    queryKey: ["reports", "projects", "export", id, params],
    ...getReportQueryOptions(Boolean(id)),
    queryFn: async () => {
      const { data } = await api.get<ReportProjectExportResponse>(reportEndpoints.GET_PROJECT_EXPORT(id!), {
        params,
      });
      return data;
    },
  });

export interface ReportProjectDetailResponse {
  success: boolean;
  data: {
    target: ReportTargetPeriod;
    project: {
      project_id: string;
      project_name: string;
      order_total: string;
      order_count: number;
      invoice_total: string;
      invoice_count: number;
      remaining_amount: string;
      remaining_percent?: string;
      achievement_percent: string;
      status?: "not_started" | "in_progress" | "completed";
    };
    monthly_revenue: Array<{
      month_start: string;
      month_label: string;
      invoice_total: string;
    }>;
  };
  message?: string;
}

export interface CreateReportTargetInput {
  report_name: string;
  report_year: string;
  start_date: string;
  end_date: string;
  target_amount: number;
  is_active?: boolean;
}

export type UpdateReportTargetInput = Partial<CreateReportTargetInput>;

export interface ReplaceReportPeriodsInput {
  quarters: Array<{
    quarter_number: number;
    start_date: string;
    end_date: string;
    target_amount: number;
  }>;
  months: Array<{
    quarter_number: number;
    month_number: number;
    month_name: string;
    start_date: string;
    end_date: string;
    target_amount: number;
  }>;
}

export const useGetReportTargetsQuery = (enabled = true) =>
  useQuery({
    queryKey: ["reports", "targets"],
    ...getReportQueryOptions(enabled),
    queryFn: async () => {
      const { data } = await api.get<ReportListResponse>(reportEndpoints.LIST_TARGETS, {
        params: { page: 1, limit: 50, sortBy: "created_at", sortOrder: "desc" },
      });
      return data;
    },
  });

export const useGetReportTargetByIdQuery = (id?: string) =>
  useQuery({
    queryKey: ["reports", "target", id],
    ...getReportQueryOptions(Boolean(id)),
    queryFn: async () => {
      const { data } = await api.get<ReportTargetResponse>(reportEndpoints.GET_TARGET_BY_ID(id!));
      return data;
    },
  });

export const useGetReportAchievementQuery = (id?: string) =>
  useQuery({
    queryKey: ["reports", "achievement", id],
    ...getReportQueryOptions(Boolean(id)),
    queryFn: async () => {
      const { data } = await api.get<ReportAchievementResponse>(reportEndpoints.GET_ACHIEVEMENT(id!));
      return data;
    },
  });

export const useGetReportDashboardQuery = (id?: string) =>
  useQuery({
    queryKey: ["reports", "dashboard", id],
    ...getReportQueryOptions(Boolean(id)),
    queryFn: async () => {
      const { data } = await api.get<ReportDashboardResponse>(reportEndpoints.GET_DASHBOARD(id!));
      return data;
    },
  });

export const useGetReportMonthsQuery = (id?: string) =>
  useQuery({
    queryKey: ["reports", "months", id],
    ...getReportQueryOptions(Boolean(id)),
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: ReportMonth[] }>(reportEndpoints.GET_MONTHS(id!));
      return data;
    },
  });

export const useGetReportMonthDetailQuery = (id?: string, monthNumber?: number | null) =>
  useQuery({
    queryKey: ["reports", "month", id, monthNumber],
    ...getReportQueryOptions(Boolean(id && monthNumber)),
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: ReportMonth }>(
        reportEndpoints.GET_MONTH_BY_NUMBER(id!, monthNumber!),
      );
      return data;
    },
  });

export const useGetReportQuartersQuery = (id?: string) =>
  useQuery({
    queryKey: ["reports", "quarters", id],
    ...getReportQueryOptions(Boolean(id)),
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: Array<ReportQuarter & { achieved_amount: number; variance_amount: number; remaining_amount?: number; remaining_percent?: number; achievement_percent: number; status: "ahead" | "behind" | "achieved" | "in_progress"; }> }>(reportEndpoints.GET_QUARTERS(id!));
      return data;
    },
  });

export const useGetReportProjectSummaryQuery = (
  id?: string,
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    status?: string;
    minAchievementPercent?: number;
    maxAchievementPercent?: number;
  },
) =>
  useQuery({
    queryKey: ["reports", "projects", id, params],
    ...getReportQueryOptions(Boolean(id)),
    queryFn: async () => {
      const { data } = await api.get<ReportProjectSummaryResponse>(reportEndpoints.GET_PROJECTS(id!), {
        params,
      });
      return data;
    },
  });

export const useGetReportProjectDetailQuery = (id?: string, projectId?: string) =>
  useQuery({
    queryKey: ["reports", "project", id, projectId],
    ...getReportQueryOptions(Boolean(id && projectId)),
    queryFn: async () => {
      const { data } = await api.get<ReportProjectDetailResponse>(reportEndpoints.GET_PROJECT_BY_ID(id!, projectId!));
      return data;
    },
  });

export const getReportExport = async (
  id: string,
  params?: {
    search?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    status?: string;
    minAchievementPercent?: number;
    maxAchievementPercent?: number;
  },
) => {
  const { data } = await api.get<ReportExportResponse>(reportEndpoints.GET_EXPORT(id), {
    params,
  });
  return data;
};

export const getReportProjectExport = async (
  id: string,
  params?: {
    search?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    status?: string;
    minAchievementPercent?: number;
    maxAchievementPercent?: number;
  },
) => {
  const { data } = await api.get<ReportProjectExportResponse>(reportEndpoints.GET_PROJECT_EXPORT(id), {
    params,
  });
  return data;
};

export const useCreateReportTargetMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateReportTargetInput) => {
      const { data } = await api.post<ReportTargetResponse>(reportEndpoints.CREATE_TARGET, payload);
      return data;
    },
    onSuccess: () => {
      appToast.success("Report target created.");
      queryClient.invalidateQueries({ queryKey: ["reports", "targets"] });
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useUpdateReportTargetMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateReportTargetInput }) => {
      const { data } = await api.patch<ReportTargetResponse>(reportEndpoints.UPDATE_TARGET(id), payload);
      return data;
    },
    onSuccess: (_, variables) => {
      appToast.success("Report target updated.");
      queryClient.invalidateQueries({ queryKey: ["reports", "targets"] });
      queryClient.invalidateQueries({ queryKey: ["reports", "target", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "achievement", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "dashboard", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "months", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "quarters", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "projects", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "project", variables.id] });
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useReplaceReportPeriodsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: ReplaceReportPeriodsInput }) => {
      const { data } = await api.put<ReportTargetResponse>(reportEndpoints.REPLACE_PERIODS(id), payload);
      return data;
    },
    onSuccess: (_, variables) => {
      appToast.success("Quarter and month targets updated.");
      queryClient.invalidateQueries({ queryKey: ["reports", "target", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "achievement", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "dashboard", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "months", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "quarters", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "projects", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["reports", "project", variables.id] });
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useDeleteReportTargetMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ success: boolean; message?: string }>(
        reportEndpoints.DELETE_TARGET(id),
      );
      return data;
    },
    onSuccess: () => {
      appToast.success("Report target deleted.");
      queryClient.invalidateQueries({ queryKey: ["reports", "targets"] });
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

// ─── Sales Target Types ───────────────────────────────────────────────────────

export interface SalesTarget {
  id: string;
  report_name: string;
  report_year: string;
  period_type: string;
  quarter_number: number | null;
  month_number: number | null;
  week_number?: number | null;
  month_name: string | null;
  start_date: string | null;
  end_date: string | null;
  target_amount: number;
  is_active: boolean;
  is_expired?: boolean;
  is_current_period?: boolean;
  assigned_to_user_id?: string | null;
  assigned_user?: { id: string; name: string; email: string } | null;
  created_by: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface SalesTargetSummary {
  id: string;
  report_name: string;
  report_year: string;
  period_type: string;
  quarter_number?: number | null;
  month_number?: number | null;
  month_name?: string | null;
  week_number?: number | null;
  parent_id?: string | null;
  target_amount: number;
  achieved_amount: number;
  order_count?: number | null;
  billed_amount?: number;
  invoice_count?: number | null;
  remaining_amount: number;
  achievement_percent: number;
  variance_amount?: number;
  status?: string | null;
  is_active?: boolean;
  is_expired?: boolean;
  is_current_period?: boolean;
  assigned_to_user_id?: string | null;
  assigned_by_user_id?: string | null;
  assigned_to_name?: string | null;
  assigned_to_email?: string | null;
  assigned_by_name?: string | null;
  assigned_by_email?: string | null;
  assigned_user?: { id: string; name: string; email: string } | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string | null;
  start_date: string | null;
  end_date: string | null;
}

export interface SalesTargetAchievement {
  id: string;
  report_name: string;
  report_year: string;
  period_type: string;
  target_amount: number;
  achieved_amount: number;
  remaining_amount: number;
  achievement_percent: number;
  status?: string | null;
  start_date: string | null;
  end_date: string | null;
  assigned_user?: { id: string; name: string; email: string } | null;
  // backend may return nested { target, summary } shape
  target?: {
    id: string;
    report_name: string;
    start_date: string | null;
    end_date: string | null;
    target_amount: number;
  };
  summary?: {
    achieved_amount: number;
    remaining_amount: number;
    achievement_percent: number;
    status?: string | null;
  };
}

export interface SalesTargetInvoice {
  id: string;
  invoice_number?: string;
  amount: number;
  date?: string;
  project_name?: string;
}

export interface SalesTargetOrder {
  id: string;
  po_number?: string | null;
  project_name?: string | null;
  total_order_amount: number;
  order_date?: string | null;
  project_id?: string | null;
}

export interface CreateSalesTargetInput {
  report_name: string;
  report_year: string;
  period_type: "year" | "quarter" | "month" | "week";
  start_date: string;
  end_date: string;
  target_amount: number;
  is_active?: boolean;
  assigned_to_user_id?: string | null;
  assigned_to_user_ids?: string[] | null;
  quarter_number?: number | null;
  month_number?: number | null;
  week_number?: number | null;
  month_name?: string | null;
  parent_id?: string | null;
}

export interface UpdateSalesTargetInput {
  report_name?: string;
  report_year?: string;
  start_date?: string;
  end_date?: string;
  target_amount?: number;
  is_active?: boolean;
}

export interface SalesTargetsListResponse {
  success: boolean;
  data: SalesTarget[];
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
}

export interface SalesTargetsSummaryResponse {
  success: boolean;
  data: SalesTargetSummary[];
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    requestId?: string;
  };
}

export interface SalesTargetAchievementResponse {
  success: boolean;
  data: SalesTargetAchievement;
}

export interface SalesTargetInvoicesResponse {
  success: boolean;
  data: SalesTargetInvoice[];
}

export interface SalesTargetOrdersResponse {
  success: boolean;
  data: SalesTargetOrder[];
}

// ─── Sales Target Queries ─────────────────────────────────────────────────────

export const useListSalesTargetsQuery = (
  params?: {
    page?: number;
    limit?: number;
    userId?: string;
    assigned_to_user_id?: string;
  },
  enabled = true,
) =>
  useQuery({
    queryKey: ["sales-targets", params],
    ...getReportQueryOptions(enabled),
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const requestParams = {
        ...params,
        assigned_to_user_id: params?.assigned_to_user_id ?? params?.userId,
      };
      const { data } = await api.get<SalesTargetsListResponse>(
        salesReportEndpoints.LIST_SALES_TARGETS,
        { params: requestParams },
      );
      return data;
    },
  });

export const useListSalesTargetsSummaryQuery = (
  params?: {
    userId?: string;
    assigned_to_user_id?: string;
    assigned_by_user_id?: string;
    report_year?: string;
    period_type?: string;
    week_number?: number;
    quarter_number?: number;
    month_number?: number;
    start_date_from?: string;
    start_date_to?: string;
    status?: string;
    page?: number;
    limit?: number;
  },
  enabled = true,
) =>
  useQuery({
    queryKey: ["sales-targets", "summary", params],
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes — fresh enough, no hammering
    retry: shouldRetryReportQuery,
    refetchOnMount: true,         // only re-fetch if data is stale on mount
    refetchOnWindowFocus: false,  // don't re-fetch every tab-switch
    refetchOnReconnect: false,
    queryFn: async () => {
      const requestParams = {
        ...params,
        assigned_to_user_id: params?.assigned_to_user_id ?? params?.userId,
      };
      const { data } = await api.get<SalesTargetsSummaryResponse>(
        salesReportEndpoints.LIST_SALES_TARGETS_SUMMARY,
        { params: requestParams },
      );
      return data;
    },
  });

export const useGetSalesTargetAchievementQuery = (id?: string) =>
  useQuery({
    queryKey: ["sales-targets", "achievement", id],
    ...getReportQueryOptions(Boolean(id)),
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data } = await api.get<SalesTargetAchievementResponse>(
        salesReportEndpoints.GET_SALES_TARGET_ACHIEVEMENT(id!),
      );
      return data;
    },
  });

export const useGetSalesTargetInvoicesQuery = (id?: string) =>
  useQuery({
    queryKey: ["sales-targets", "invoices", id],
    ...getReportQueryOptions(Boolean(id)),
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data } = await api.get<SalesTargetInvoicesResponse>(
        salesReportEndpoints.GET_SALES_TARGET_INVOICES(id!),
      );
      return data;
    },
  });

export const useGetSalesTargetOrdersQuery = (id?: string) =>
  useQuery({
    queryKey: ["sales-targets", "orders", id],
    ...getReportQueryOptions(Boolean(id)),
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data } = await api.get<SalesTargetOrdersResponse>(
        salesReportEndpoints.GET_SALES_TARGET_ORDERS(id!),
      );
      return data;
    },
  });

// ─── Sales Target Mutations ───────────────────────────────────────────────────

export const useCreateSalesTargetMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateSalesTargetInput | CreateSalesTargetInput[]) => {
      const { data } = await api.post<{ success: boolean; data: SalesTarget | SalesTarget[] }>(
        salesReportEndpoints.CREATE_SALES_TARGET,
        payload,
      );
      return data;
    },
    onSuccess: () => {
      appToast.success("Sales target created.");
      queryClient.invalidateQueries({ queryKey: ["sales-targets"] });
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useUpdateSalesTargetMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateSalesTargetInput;
    }) => {
      const { data } = await api.put<{ success: boolean; data: SalesTarget }>(
        salesReportEndpoints.UPDATE_SALES_TARGET(id),
        payload,
      );
      return data;
    },
    onSuccess: (_, variables) => {
      appToast.success("Sales target updated.");
      queryClient.invalidateQueries({ queryKey: ["sales-targets"] });
      queryClient.invalidateQueries({
        queryKey: ["sales-targets", "achievement", variables.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["sales-targets", "invoices", variables.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["sales-targets", "orders", variables.id],
      });
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useDeleteSalesTargetMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ success: boolean; data: { id: string } }>(
        salesReportEndpoints.DELETE_SALES_TARGET(id),
      );
      return data;
    },
    onSuccess: () => {
      appToast.success("Sales target deleted.");
      queryClient.invalidateQueries({ queryKey: ["sales-targets"] });
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};
