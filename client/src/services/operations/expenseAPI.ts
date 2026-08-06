import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
  type UseMutationResult,
} from "@tanstack/react-query";
import appToast from "@/components/common/toast";
import { normalizeExpenseForClient } from "@/components/core/expense/expenseFormConfig";
import { deriveExpenseStatus } from "@/components/core/expense/expenseStatus";
import type {
  CreateExpenseItemPayload,
  CreateExpensePayload,
  Expense,
  ExpenseStatus,
  ItemStatus as ExpenseItemStatus,
  Project,
  UpdateExpenseItemPayload,
  UpdateExpensePayload,
  User,
} from "@/components/core/expense/expense.types";
import { API_BASE_URL, api, getErrorMessage } from "../api";
import { expenseEndpoints } from "../endpoints";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    pagination?: PaginationMeta;
    requestId?: string;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ExpenseListParams {
  created_by?: string;
  updated_by?: string;
  approved_by?: string;
  project_id?: string;
  project_ids?: string;
  status?: ExpenseStatus;
  start_date?: string;
  end_date?: string;
  submitted_start_date?: string;
  submitted_end_date?: string;
  approved_start_date?: string;
  approved_end_date?: string;
  updated_start_date?: string;
  updated_end_date?: string;
  min_total_amount?: string;
  max_total_amount?: string;
  min_approved_amount?: string;
  max_approved_amount?: string;
  has_pending_items?: string;
  has_rejected_items?: string;
  item_status?: ExpenseItemStatus;
  item_category?: string;
  table_type?: string;
  so_code?: string;
  location?: string;
  item_start_date?: string;
  item_end_date?: string;
  min_item_amount?: string;
  max_item_amount?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  page?: number | string;
  limit?: number | string;
  pageSize?: number | string;
  page_size?: number | string;
  perPage?: number | string;
  per_page?: number | string;
}

export type ExpenseResponse = ApiResponse<Expense>;
export type ExpensesListResponse = ApiResponse<Expense[]>;
export type ProjectsResponse = ApiResponse<Project[]>;
export type UsersResponse = ApiResponse<User[]>;
type DeleteExpenseItemResponse = ApiResponse<{ id: string }>;
type BulkDeleteExpensesResponse = ApiResponse<{
  deletedIds: string[];
}>;

export const CATEGORY_OPTIONS = [
  { label: "Travel", value: "travel" },
  { label: "Lodging", value: "lodging" },
  { label: "Food", value: "food" },
  { label: "Other", value: "other" },
] as const;

export const STATUS_COLORS = {
  draft: "bg-gray-100 text-gray-800 border-gray-200",
  submitted: "bg-blue-100 text-blue-800 border-blue-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  partially_approved: "bg-yellow-100 text-yellow-800 border-yellow-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
} as const;

export const STATUS_LABELS = {
  draft: "Draft",
  submitted: "Submitted",
  approved: "Approved",
  partially_approved: "Partially Approved",
  rejected: "Rejected",
  pending: "Pending",
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// QUERY KEYS
// ─────────────────────────────────────────────────────────────────────────────

export const expenseKeys = {
  all: ["expenses"] as const,
  list: (scope: "all" | "mine") => ["expenses", "list", scope] as const,
  detail: (id: string) => ["expenses", id] as const,
  items: (expenseId: string) => ["expenses", expenseId, "items"] as const,
};

export const dropdownKeys = {
  projects: ["projects"] as const,
  users: ["users"] as const,
};

const cleanExpenseListParams = (params?: ExpenseListParams) =>
  Object.fromEntries(
    Object.entries(params ?? {}).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );

// ─────────────────────────────────────────────────────────────────────────────
// TOAST OPTIONS
// ─────────────────────────────────────────────────────────────────────────────

export const useExpense = (id: string): UseQueryResult<Expense> => {
  return useQuery({
    queryKey: expenseKeys.detail(id),
    enabled: !!id,
    staleTime: 30 * 1000,
    retry: 2,
    queryFn: async () => {
      const { data } = await api.get<ExpenseResponse>(
        expenseEndpoints.GET_EXPENSE_BY_ID(id)
      );
      return data.data;
    },
  });
};

export const getExpensePdfUrl = (id: string) =>
  `${API_BASE_URL}${expenseEndpoints.GET_EXPENSE_PDF(id)}`;

export const openExpensePdf = async (expenseId: string) => {
  try {
    const pdfResponse = await api.post(
      expenseEndpoints.GET_EXPENSE_PDF(expenseId),
      {},
      { responseType: "blob" },
    );

    const pdfBlob = new Blob([pdfResponse.data], { type: "application/pdf" });
    const objectUrl = URL.createObjectURL(pdfBlob);

    const popup = window.open(objectUrl, "_blank", "noopener");
    if (!popup) {
      appToast.error("Unable to open the expense PDF. Please allow pop-ups and try again.");
    }

    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  } catch (error: unknown) {
    appToast.error(getErrorMessage(error));
    window.open(getExpensePdfUrl(expenseId), "_blank", "noopener");
  }
};

const fetchExpenseById = async (expenseId: string) => {
  const { data } = await api.get<ExpenseResponse>(
    expenseEndpoints.GET_EXPENSE_BY_ID(expenseId),
  );
  return data.data;
};

const syncExpenseStatusAfterReview = async (expenseId: string, expense: Expense) => {
  const normalizedExpense = normalizeExpenseForClient(expense);
  if (!normalizedExpense) {
    return expense;
  }

  if (normalizedExpense.items.some((item) => item.status === "pending")) {
    return normalizedExpense;
  }

  const derivedStatus = deriveExpenseStatus(normalizedExpense);
  if (derivedStatus !== normalizedExpense.status) {
    await api.patch<ExpenseResponse>(expenseEndpoints.UPDATE_EXPENSE(expenseId), {
      status: derivedStatus,
    });
    return fetchExpenseById(expenseId);
  }

  return normalizedExpense;
};

export const useAllExpensesQuery = (
  params?: ExpenseListParams,
  enabled = true,
  scopeKey = "default",
): UseQueryResult<{ expenses: Expense[]; pagination: PaginationMeta | null }> => {
  return useQuery({
    queryKey: [...expenseKeys.list("all"), scopeKey, cleanExpenseListParams(params)],
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    retry: 2,
    queryFn: async () => {
      const { data } = await api.get<ExpensesListResponse>(
        expenseEndpoints.LIST_ALL_EXPENSES,
        { params: cleanExpenseListParams(params) },
      );
      return {
        expenses: data.data ?? [],
        pagination: data.meta?.pagination ?? null,
      };
    },
  });
};

export const useMyExpensesQuery = (
  params?: ExpenseListParams,
  enabled = true
): UseQueryResult<Expense[]> => {
  return useQuery({
    queryKey: [...expenseKeys.list("mine"), cleanExpenseListParams(params)],
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    retry: 2,
    queryFn: async () => {
      const { data } = await api.get<ExpensesListResponse>(
        expenseEndpoints.LIST_MY_EXPENSES,
        { params: cleanExpenseListParams(params) },
      );
      return data.data;
    },
  });
};

export const useProjectsQuery = (): UseQueryResult<Project[]> => {
  return useQuery({
    queryKey: dropdownKeys.projects,
    staleTime: 5 * 60 * 1000,
    retry: 2,
    queryFn: async () => {
      const { data } = await api.get<ProjectsResponse>(
        expenseEndpoints.GET_PROJECTS,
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

export const useUsersQuery = (): UseQueryResult<User[]> => {
  return useQuery({
    queryKey: dropdownKeys.users,
    staleTime: 5 * 60 * 1000,
    retry: 2,
    queryFn: async () => {
      const { data } = await api.get<UsersResponse>(
        expenseEndpoints.GET_USERS
      );
      return data.data;
    },
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS
// ─────────────────────────────────────────────────────────────────────────────

export const useCreateExpense = (): UseMutationResult<
  ExpenseResponse,
  unknown,
  CreateExpensePayload
> => {
  const queryClient = useQueryClient();

  return useMutation({
    retry: 0,
    mutationFn: async (payload: CreateExpensePayload) => {
      const { data } = await api.post<ExpenseResponse>(
        expenseEndpoints.CREATE_EXPENSE,
        payload
      );
      return data;
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      appToast.success(response.message);
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useUpdateExpense = (expenseId: string): UseMutationResult<
  ExpenseResponse,
  unknown,
  UpdateExpensePayload
> => {
  const queryClient = useQueryClient();

  return useMutation({
    retry: 0,
    mutationFn: async (payload: UpdateExpensePayload) => {
      const { data } = await api.patch<ExpenseResponse>(
        expenseEndpoints.UPDATE_EXPENSE(expenseId),
        payload
      );
      return data;
    },
    onSuccess: (response) => {
      queryClient.setQueryData(expenseKeys.detail(expenseId), response.data);
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      appToast.success(response.message);
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useSubmitExpense = (expenseId: string): UseMutationResult<
  ExpenseResponse,
  unknown,
  void
> => {
  const queryClient = useQueryClient();

  return useMutation({
    retry: 0,
    mutationFn: async () => {
      const { data } = await api.post<ExpenseResponse>(
        expenseEndpoints.SUBMIT_EXPENSE(expenseId),
        { status: "submitted" }
      );
      return data;
    },
    onSuccess: (response) => {
      queryClient.setQueryData(expenseKeys.detail(expenseId), response.data);
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      appToast.success(response.message);
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useDeleteExpense = (expenseId: string): UseMutationResult<
  ApiResponse<{ deleted: boolean }>,
  unknown,
  void
> => {
  const queryClient = useQueryClient();

  return useMutation({
    retry: 0,
    mutationFn: async () => {
      const { data } = await api.delete<ApiResponse<{ deleted: boolean }>>(
        expenseEndpoints.DELETE_EXPENSE(expenseId)
      );
      return data;
    },
    onSuccess: (response) => {
      queryClient.removeQueries({ queryKey: expenseKeys.detail(expenseId) });
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      appToast.success(response.message);
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useAddExpenseItem = (expenseId: string): UseMutationResult<
  ExpenseResponse,
  unknown,
  CreateExpenseItemPayload
> => {
  const queryClient = useQueryClient();

  return useMutation({
    retry: 0,
    mutationFn: async (payload: CreateExpenseItemPayload) => {
      const { data } = await api.post<ExpenseResponse>(
        expenseEndpoints.ADD_EXPENSE_ITEM(expenseId),
        payload
      );
      return data;
    },
    onSuccess: (response) => {
      queryClient.setQueryData(expenseKeys.detail(expenseId), response.data);
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      appToast.success(response.message);
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useUpdateExpenseItem = (expenseId: string): UseMutationResult<
  ExpenseResponse,
  unknown,
  { itemId: string; payload: UpdateExpenseItemPayload }
> => {
  const queryClient = useQueryClient();

  return useMutation({
    retry: 0,
    mutationFn: async ({ itemId, payload }) => {
      const { data } = await api.patch<ExpenseResponse>(
        expenseEndpoints.UPDATE_EXPENSE_ITEM(expenseId, itemId),
        payload
      );
      return data;
    },
    onSuccess: (response) => {
      queryClient.setQueryData(expenseKeys.detail(expenseId), response.data);
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      appToast.success(response.message);
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useDeleteExpenseItem = (expenseId: string): UseMutationResult<
  ExpenseResponse,
  unknown,
  string
> => {
  const queryClient = useQueryClient();

  return useMutation({
    retry: 0,
    mutationFn: async (itemId: string) => {
      const { data: deleteResponse } = await api.delete<DeleteExpenseItemResponse>(
        expenseEndpoints.DELETE_EXPENSE_ITEM(expenseId, itemId)
      );
      const { data: expenseResponse } = await api.get<ExpenseResponse>(
        expenseEndpoints.GET_EXPENSE_BY_ID(expenseId)
      );

      return {
        data: expenseResponse.data,
        message: deleteResponse.message,
        success: deleteResponse.success,
      };
    },
    onSuccess: (response) => {
      queryClient.setQueryData(expenseKeys.detail(expenseId), response.data);
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      appToast.success(response.message);
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useApproveExpenseItem = (expenseId: string): UseMutationResult<
  ExpenseResponse,
  unknown,
  { itemId: string; approvedAmount?: number }
> => {
  const queryClient = useQueryClient();

  return useMutation({
    retry: 0,
    mutationFn: async ({ itemId, approvedAmount }) => {
      const { data } = await api.post<ExpenseResponse>(
        expenseEndpoints.APPROVE_EXPENSE_ITEM(expenseId, itemId),
        { approved_amount: approvedAmount }
      );
      const refreshedExpense = await fetchExpenseById(expenseId);
      const syncedExpense = await syncExpenseStatusAfterReview(expenseId, refreshedExpense);
      return {
        ...data,
        data: syncedExpense,
      };
    },
    onSuccess: (response) => {
      queryClient.setQueryData(expenseKeys.detail(expenseId), response.data);
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      appToast.success(response.message);
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useRejectExpenseItem = (expenseId: string): UseMutationResult<
  ExpenseResponse,
  unknown,
  { itemId: string; rejectionReason: string }
> => {
  const queryClient = useQueryClient();

  return useMutation({
    retry: 0,
    mutationFn: async ({ itemId, rejectionReason }) => {
      const { data } = await api.post<ExpenseResponse>(
        expenseEndpoints.REJECT_EXPENSE_ITEM(expenseId, itemId),
        { rejection_reason: rejectionReason }
      );
      const refreshedExpense = await fetchExpenseById(expenseId);
      const syncedExpense = await syncExpenseStatusAfterReview(expenseId, refreshedExpense);
      return {
        ...data,
        data: syncedExpense,
      };
    },
    onSuccess: (response) => {
      queryClient.setQueryData(expenseKeys.detail(expenseId), response.data);
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      appToast.success(response.message);
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};
 export const useBulkDeleteExpensesMutation = (): UseMutationResult<
  BulkDeleteExpensesResponse,
  unknown,
  { ids: string[] }
> => {
  const queryClient = useQueryClient();
 
  return useMutation({
    retry: 0,
    mutationFn: async ({ ids }: { ids: string[] }) => {
      const { data } = await api.post<BulkDeleteExpensesResponse>(
        expenseEndpoints.BULK_DELETE_EXPENSES,
        { ids },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};
 
