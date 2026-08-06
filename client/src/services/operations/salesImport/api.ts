import { type InfiniteData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import appToast from "@/components/common/toast";
import { api } from "@/services/api";
import { formatErrorForToast } from "@/utils/errorFormatter";
import { importFileEndpoints, leadEndpoints, userEndpoints } from "@/services/endpoints";
import type { Option } from "@/components/common/AsyncSelect";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: {
    pagination?: PaginationMeta;
    requestId?: string;
  };
}

export interface ImportFileItem {
  id: string;
  name: string;
  state?: string | null;
  created_by?: string | null;
  created_by_name?: string | null;
  created_at: string;
  contact_count?: number;
  lead_count?: number;
}

export interface FileContactItem {
  id: string;
  name: string;
  notes?: string | null;
  company_id?: string | null;
  company_name?: string | null;
  email: string[];
  phone_no: string[];
  designation?: string | null;
  city?: string | null;
  state?: string | null;
  pin?: string | null;
  metadata?: Record<string, unknown> | null;
  import_file_id: string;
  status?: string | null;
  created_by?: string | null;
  updated_by_name?: string | null;
  created_at: string;
  updated_at?: string | null;
  is_transferred_to_lead?: boolean;
}

export interface LeadItem {
  id: string;
  contact_id: string;
  priority?: "low" | "medium" | "high";
  status: string;
  description?: string | null;
  accessibility?: string[];
  assigned_users?: string[];
  assigned_user_names?: string[];
  created_at: string;
  updated_at?: string | null;
  import_file_id?: string | null;
  contact_name?: string | null;
  notes?: string | null;
  company_id?: string | null;
  company_name?: string | null;
  email?: string[];
  phone_no?: string[];
  designation?: string | null;
  city?: string | null;
  state?: string | null;
  pin?: string | null;
  metadata?: Record<string, unknown> | null;
  contact_type?: string | null;
  created_by_name?: string | null;
  updated_by_name?: string | null;
}

export interface ImportFilesFilters {
  search?: string;
  page?: number;
  limit?: number;
}

export interface ImportFileContactsFilters extends ImportFilesFilters {
  status?: string;
  company_id?: string;
  company_name?: string;
  city?: string;
  state?: string;
  designation?: string;
  created_by?: string;
  start_date?: string;
  end_date?: string;
  has_email?: string;
  has_phone?: string;
  is_transferred_to_lead?: string;
}

export interface LeadsFilters extends ImportFilesFilters {
  status?: string;
  assigned_to?: string;
  created_by?: string;
  accessible_to_user_id?: string;
  contact_type?: string;
  priority?: "low" | "medium" | "high";
  company_id?: string;
  company_name?: string;
  city?: string;
  state?: string;
  created_at?: string;
  created_at_from?: string;
  created_at_to?: string;
  has_email?: string;
  has_phone?: string;
  is_transferred?: string;
}

export interface ImportFileResult {
  import_file?: ImportFileItem;
  imported_count?: number;
  failed_count?: number;
  fields?: {
    standard: string[];
    metadata: string[];
  };
}

export interface ImportFileFields {
  standard: string[];
  metadata: string[];
}

export interface TransferToLeadResult {
  requested_count: number;
  transferred_count: number;
  skipped_count: number;
}

type ImportFileContactsQueryData = {
  importFile: ImportFileItem;
  items: FileContactItem[];
  fields: ImportFileFields;
  pagination?: PaginationMeta;
};

const salesImportKeys = {
  all: ["sales-import"] as const,
  importFiles: (filters: ImportFilesFilters) => ["sales-import", "files", filters] as const,
  importFileDetail: (id: string) => ["sales-import", "file", id] as const,
  importFileContacts: (id: string, filters: ImportFileContactsFilters) =>
    ["sales-import", "file-contacts", id, filters] as const,
  importFileStateAnalytics: (filters: ImportFileStateAnalyticsFilters) =>
    ["sales-import", "state-analytics", filters] as const,
  leads: (filters: LeadsFilters) => ["sales-import", "leads", filters] as const,
  leadsInfinite: (filters: LeadsFilters, limit: number) =>
    ["sales-import", "leads", "infinite", filters, limit] as const,
  leadDetail: (id: string) => ["sales-import", "lead", id] as const,
};

const toQueryString = <T extends object>(params: T) => {
  const query = new URLSearchParams();

  Object.entries(params as Record<string, unknown>).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return;
    }

    query.set(key, String(value));
  });

  const queryString = query.toString();
  return queryString ? `?${queryString}` : "";
};

export const loadSalesUserOptions = async (inputValue = ""): Promise<Option[]> => {
  const params: Record<string, unknown> = {
    page: 1,
    limit: 25,
    department: "sales",
  };

  const search = inputValue.trim();
  if (search.length >= 2) {
    params.search = search;
  }

  const { data } = await api.get<ApiResponse<any[]>>(userEndpoints.GET_USER_LIST, {
    params,
  });

  return (data?.data ?? []).map((user: any) => ({
    value: user.id,
    label:
      user.fullName ||
      user.full_name ||
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      user.email ||
      "Unknown User",
  }));
};

export const useImportFilesQuery = (filters: ImportFilesFilters) =>
  useQuery({
    queryKey: salesImportKeys.importFiles(filters),
    queryFn: async () => {
      const response = await api.get<ApiResponse<ImportFileItem[]>>(
        `${importFileEndpoints.LIST}${toQueryString(filters)}`,
      );

      return {
        items: response.data.data ?? [],
        pagination: response.data.meta?.pagination,
      };
    },
  });

export const useImportFileDetailQuery = (id?: string) =>
  useQuery({
    queryKey: salesImportKeys.importFileDetail(id || ""),
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await api.get<ApiResponse<ImportFileItem>>(
        importFileEndpoints.GET_BY_ID(id as string),
      );

      return response.data.data;
    },
  });

export const useImportFileContactsQuery = (
  id?: string,
  filters: ImportFileContactsFilters = {},
  options?: {
    enabled?: boolean;
  },
) =>
  useQuery({
    queryKey: salesImportKeys.importFileContacts(id || "", filters),
    enabled: Boolean(id) && (options?.enabled ?? true),
    queryFn: async () => {
      const response = await api.get<
        ApiResponse<{ import_file: ImportFileItem; contacts: FileContactItem[]; fields?: ImportFileFields }>
      >(`${importFileEndpoints.GET_CONTACTS(id as string)}${toQueryString(filters)}`);

      return {
        importFile: response.data.data.import_file,
        items: response.data.data.contacts ?? [],
        fields: response.data.data.fields ?? { standard: [], metadata: [] },
        pagination: response.data.meta?.pagination,
      };
    },
  });

export const useImportFileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ file, name, state }: { file: File; name?: string; state?: string }) => {
      const formData = new FormData();
      formData.append("file", file);
      const trimmedName = name?.trim();
      if (trimmedName) {
        formData.append("name", trimmedName);
      }
      const trimmedState = state?.trim();
      if (trimmedState) {
        formData.append("state", trimmedState);
      }

      const response = await api.post<ApiResponse<ImportFileResult>>(
        importFileEndpoints.IMPORT,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesImportKeys.all });
      appToast.success("File imported successfully");
    },
    onError: (error) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      appToast.error(mainMessage, parameterMessages[0]);
    },
  });
};

export const useBulkDeleteImportFilesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await api.post<ApiResponse<{ deleted: number; deletedIds: string[]; failed: { id: string; reason: string }[] }>>(
        importFileEndpoints.BULK_DELETE,
        { ids },
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: salesImportKeys.all });
      const deleted = data.data?.deleted ?? 0;
      const failed = data.data?.failed ?? [];
      const failedCount = failed.length;
      
      // Use the backend message if available, otherwise construct one
      if (data.message) {
        // Backend provides a detailed message
        if (failedCount > 0) {
          // Show detailed failure reasons
          const linkedToLeads = failed.filter(f => f.reason.includes("linked to leads")).length;
          const permissionDenied = failed.filter(f => f.reason.includes("Permission denied")).length;
          const notFound = failed.filter(f => f.reason.includes("not found")).length;
          const otherErrors = failedCount - linkedToLeads - permissionDenied - notFound;
          
          const failureDetails: string[] = [];
          if (linkedToLeads > 0) failureDetails.push(`${linkedToLeads} contact(s) linked to leads`);
          if (permissionDenied > 0) failureDetails.push(`${permissionDenied} permission denied`);
          if (notFound > 0) failureDetails.push(`${notFound} not found`);
          if (otherErrors > 0) failureDetails.push(`${otherErrors} other errors`);
          
          appToast.success(
            data.message,
            failureDetails.length > 0 ? `Failed: ${failureDetails.join(", ")}` : undefined,
          );
        } else {
          appToast.success(data.message);
        }
      } else {
        // Fallback to old format if backend doesn't provide message
        if (failedCount > 0) {
          appToast.success(
            `${deleted} file(s) deleted`,
            `${failedCount} file(s) could not be deleted`,
          );
        } else {
          appToast.success(`${deleted} file(s) deleted successfully`);
        }
      }
    },
    onError: (error) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      appToast.error(mainMessage, parameterMessages[0]);
    },
  });
};

export const useTransferFileContactsToLeadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      contactIds,
      contactType,
    }: {
      contactIds: string[];
      contactType?: "file_contact" | "organization" | "my_contact";
    }) => {
      const response = await api.post<ApiResponse<TransferToLeadResult>>(
        leadEndpoints.TRANSFER,
        {
          contact_ids: contactIds,
          ...(contactType ? { contact_type: contactType } : {}),
        },
      );

      return response.data.data;
    },
    onMutate: async ({ contactIds, contactType }) => {
      if (contactType && contactType !== "file_contact") {
        return { previousFileContacts: [] };
      }

      const contactIdSet = new Set(contactIds);
      const queryKey = ["sales-import", "file-contacts"] as const;

      await queryClient.cancelQueries({ queryKey });
      const previousFileContacts = queryClient.getQueriesData<ImportFileContactsQueryData>({ queryKey });

      queryClient.setQueriesData<ImportFileContactsQueryData>({ queryKey }, (current) => {
        if (!current) return current;

        return {
          ...current,
          items: current.items.map((contact) =>
            contactIdSet.has(contact.id)
              ? { ...contact, is_transferred_to_lead: true }
              : contact,
          ),
        };
      });

      return { previousFileContacts };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: salesImportKeys.all });
      appToast.success(
        "Contacts transferred to leads",
        `${data.transferred_count} transferred, ${data.skipped_count} skipped`,
      );
    },
    onError: (error, _variables, context) => {
      context?.previousFileContacts.forEach(([queryKey, queryData]) => {
        queryClient.setQueryData(queryKey, queryData);
      });
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      appToast.error(mainMessage, parameterMessages[0]);
    },
  });
};

export interface ImportFileStateAnalyticsFilters {
  state?: string;
  created_by?: string;
  from?: string;
  to?: string;
}

export interface ImportFileStateAnalyticsItem {
  state: string;
  file_count: number;
  import_file_ids: string[];
  upload_start_date: string | null;
  upload_end_date: string | null;
  total_contacts: number;
  status_new: number;
  status_tellicalling: number;
  status_follow_up: number;
  status_opportunity: number;
  status_converted: number;
  status_sld: number;
  status_technical_offer: number;
  status_approved: number;
  status_po: number;
  status_cancelled: number;
  contacts_with_email: number;
  contacts_with_phone: number;
  contacts_with_company: number;
  contacts_with_designation: number;
  contacts_with_city: number;
  contacts_with_state: number;
  total_leads: number;
  lead_status_new: number;
  lead_status_tellicalling: number;
  lead_status_follow_up: number;
  lead_status_opportunity: number;
  lead_status_converted: number;
  lead_status_sld: number;
  lead_status_technical_offer: number;
  lead_status_approved: number;
  lead_status_po: number;
  lead_status_cancelled: number;
}

export interface ImportFileStateAnalyticsResult {
  filters: Record<string, unknown>;
  analytics: ImportFileStateAnalyticsItem[];
}

export interface ImportFileAnalytics {
  // contact stats
  total_contacts: number;
  status_new: number;
  status_tellicalling: number;
  status_follow_up: number;
  status_opportunity: number;
  status_converted: number;
  status_sld: number;
  status_technical_offer: number;
  status_approved: number;
  status_po: number;
  status_cancelled: number;
  contacts_with_email: number;
  contacts_with_phone: number;
  contacts_with_company: number;
  contacts_with_designation: number;
  contacts_with_city: number;
  contacts_with_state: number;
  // lead stats
  total_leads: number;
  lead_status_new: number;
  lead_status_tellicalling: number;
  lead_status_follow_up: number;
  lead_status_opportunity: number;
  lead_status_converted: number;
  lead_status_sld: number;
  lead_status_technical_offer: number;
  lead_status_approved: number;
  lead_status_po: number;
  lead_status_cancelled: number;
  // company/geo stats
  unique_companies: number;
  unique_cities: number;
  unique_states: number;
  unique_designations: number;
  // top lists
  top_companies: { company_id: string; company_name: string; contact_count: number }[];
  top_cities: { city: string; contact_count: number }[];
  top_states: { state: string; contact_count: number }[];
}

export interface ImportFileAnalyticsResult {
  import_file: ImportFileItem;
  analytics: ImportFileAnalytics;
}

export const useImportFileAnalyticsQuery = (id?: string) =>
  useQuery({
    queryKey: [...salesImportKeys.importFileDetail(id || ""), "analytics"],
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await api.get<ApiResponse<ImportFileAnalyticsResult>>(
        importFileEndpoints.GET_ANALYTICS(id as string),
      );
      return response.data.data;
    },
  });

export const useImportFileStateAnalyticsQuery = (
  filters: ImportFileStateAnalyticsFilters = {},
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: salesImportKeys.importFileStateAnalytics(filters),
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const response = await api.get<ApiResponse<ImportFileStateAnalyticsResult>>(
        `${importFileEndpoints.GET_STATE_ANALYTICS}${toQueryString(filters)}`,
      );
      // backend returns { filters, analytics: [...] }
      return response.data.data;
    },
  });

export const useLeadsQuery = (
  filters: LeadsFilters,
  options?: {
    enabled?: boolean;
  },
) =>
  useQuery({
    queryKey: salesImportKeys.leads(filters),
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const response = await api.get<ApiResponse<LeadItem[]>>(
        `${leadEndpoints.LIST}${toQueryString(filters)}`,
      );

      return {
        items: response.data.data ?? [],
        pagination: response.data.meta?.pagination,
      };
    },
  });

export const useInfiniteLeadsQuery = (
  filters: LeadsFilters,
  limit = 20,
  options?: {
    enabled?: boolean;
  },
) =>
  useInfiniteQuery({
    queryKey: salesImportKeys.leadsInfinite(filters, limit),
    enabled: options?.enabled ?? true,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response = await api.get<ApiResponse<LeadItem[]>>(
        `${leadEndpoints.LIST}${toQueryString({
          ...filters,
          page: Number(pageParam),
          limit,
        })}`,
      );

      return {
        items: response.data.data ?? [],
        pagination: response.data.meta?.pagination,
      };
    },
    getNextPageParam: (lastPage) => {
      const pagination = lastPage.pagination;
      if (!pagination?.hasNext) {
        return undefined;
      }

      return pagination.page + 1;
    },
  });

export const useLeadByIdQuery = (id?: string) =>
  useQuery({
    queryKey: salesImportKeys.leadDetail(id || ""),
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await api.get<ApiResponse<LeadItem>>(
        leadEndpoints.GET_BY_ID(id as string),
      );
      return response.data.data;
    },
  });

export const useDeleteLeadsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await api.delete<ApiResponse<{ deleted: number; failed: { id: string; reason: string }[] }>>(
        leadEndpoints.BULK_DELETE,
        { data: { ids } },
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: salesImportKeys.all });
      const deleted = data.data?.deleted ?? 0;
      const failedCount = data.data?.failed?.length ?? 0;
      if (failedCount > 0) {
        appToast.success(`${deleted} lead(s) deleted`, `${failedCount} could not be deleted`);
      } else {
        appToast.success(`${deleted} lead(s) deleted successfully`);
      }
    },
    onError: (error) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      appToast.error(mainMessage, parameterMessages[0]);
    },
  });
};

export interface UpdateFileContactPayload {
  id: string;
  name?: string | null;
  notes?: string | null;
  company_name?: string | null;
  email?: string[];
  phone_no?: string[];
  designation?: string | null;
  city?: string | null;
  state?: string | null;
  pin?: string | null;
  status?: string | null;
  metadata?: Record<string, unknown> | null;
}

export const useUpdateFileContactMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...body }: UpdateFileContactPayload) => {
      const response = await api.put<ApiResponse<{ contact: FileContactItem; changes: { hasChanges: boolean; changedFields: string[] } }>>(
        importFileEndpoints.UPDATE_FILE_CONTACT(id),
        body,
      );
      return response.data.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: salesImportKeys.all });
      if (data.changes.hasChanges) {
        appToast.success("Contact updated successfully");
      } else {
        appToast.info("No changes detected");
      }
    },
    onError: (error) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      appToast.error(mainMessage, parameterMessages[0]);
    },
  });
};

export const useUpdateLeadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      assigned_users,
      description,
      accessibility,
      priority,
    }: {
      id: string;
      assigned_users?: string[];
      description?: string;
      accessibility?: string[];
      priority?: "low" | "medium" | "high";
    }) => {
      const response = await api.patch<ApiResponse<LeadItem>>(
        leadEndpoints.GET_BY_ID(id),
        { assigned_users, description: description ?? null, accessibility, priority },
      );
      return response.data.data;
    },
    onSuccess: (updatedLead, variables) => {
      const patchLead = (item: LeadItem) =>
        item.id === variables.id ? { ...item, ...updatedLead } : item;

      // Patch cache immediately so AG Grid re-renders the updated row
      queryClient.setQueriesData<{ items: LeadItem[]; pagination?: PaginationMeta }>(
        { queryKey: ["sales-import", "leads"], exact: false, predicate: ({ queryKey }) => queryKey[2] !== "infinite" },
        (old) => {
          if (!old) return old;
          if (!Array.isArray(old.items)) return old;
          return {
            ...old,
            items: old.items.map(patchLead),
          };
        },
      );

      queryClient.setQueriesData<InfiniteData<{ items: LeadItem[]; pagination?: PaginationMeta }>>(
        { queryKey: ["sales-import", "leads", "infinite"], exact: false },
        (old) => {
          if (!old) return old;
          if (!Array.isArray(old.pages)) return old;
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: Array.isArray(page.items) ? page.items.map(patchLead) : page.items,
            })),
          };
        },
      );

      queryClient.setQueryData(salesImportKeys.leadDetail(variables.id), updatedLead);
      // Force immediate refetch bypassing global staleTime
      void queryClient.refetchQueries({ queryKey: ["sales-import", "leads"], type: "active" });
      appToast.success("Lead updated successfully");
    },
    onError: (error) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      appToast.error(mainMessage, parameterMessages[0]);
    },
  });
};
