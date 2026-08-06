import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api } from "../api";
import { contactEndpoints, leadEndpoints } from "../endpoints";
import { formatErrorForToast } from "@/utils/errorFormatter";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: {
    pagination?: PaginationMeta;
    requestId?: string;
  };
}

export type ContactMetadata =
  | Record<string, unknown>
  | Array<Record<string, unknown>>;

export interface Contact {
  id: string;
  name?: string | null;
  notes?: string | null;
  contact_type?: string | null;
  type?: string | null;
  follow_up_status?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  description?: string | null;
  company_id?: string | null;
  source?: string | null;
  current_status?: string | null;
  accessibility?: string[] | null;
  metadata?: ContactMetadata | null;
  assigned_to?: string | null;
  assigned_to_name?: string | null;
  assigned_to_email?: string | null;
  emails: string[];
  phone_numbers: string[];
  designation?: string | null;
  address?: ContactAddress | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  attachments?: string[] | null;
  assigned_by?: string | null;
  assigned_by_name?: string | null;
  assigned_at?: string | null;
  created_at?: string;
  created_by?: string | null;
  created_by_name?: string | null;
  updated_at?: string;
  updated_by?: string | null;
  updated_by_name?: string | null;
  created_by_email?: string | null;
  updated_by_email?: string | null;
}

export interface ContactAddress {
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  circle?: string | null;
  division?: string | null;
  subdivision?: string | null;
  discom?: string | null;
}

export interface CompanyDetails {
  emails?: string[];
  phones?: string[];
  website?: string | null;
  address?: ContactAddress | null;
}

export type FollowUpContactType =
  | "my_contact"
  | "organization"
  | "orgnization"
  | "lead"
  | "file_contact";

export interface ContactFollowUp {
  contact_id: string;
  id?: string | null;
  contact_type?: FollowUpContactType | null;
  status?: FollowUpStatus | null;
  follow_up_type?: FollowUpType | null;
  title?: string | null;
  description?: string | null;
  files?: string[] | null;
  follow_up_date?: string | null;
  next_follow_up_date?: string | null;
  closing_date?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  created_by?: string | null;
  created_by_name?: string | null;
  updated_by?: string | null;
  updated_by_name?: string | null;
  [key: string]: unknown;
}

export type FollowUpStatus =
  | "new"
  | "tellicalling"
  | "follow_up"
  | "technical_offer"
  | "commercial_offer"
  | "negotiation"
  | "converted"
  | "cancelled"
  | "hold";

export type FollowUpType =
  | "call"
  | "meeting"
  | "email"
  | "task"
  | "chat"
  | "others";

export interface CreateContactFollowUpInput {
  contactId: string;
  contact_type?: FollowUpContactType | null;
  status?: FollowUpStatus | null;
  follow_up_type?: FollowUpType | null;
  title?: string | null;
  description?: string | null;
  files?: string[] | null;
  follow_up_date?: string | null;
  next_follow_up_date?: string | null;
  closing_date?: string | null;
}

export interface ContactFollowUpsPage {
  items: ContactFollowUp[];
  pagination?: PaginationMeta;
}

export interface ContactSummary {
  total?: number;
  [key: string]: unknown;
}

export interface ContactImportOptions {
  types?: Array<"follow_up" | "lead" | "customer">;
  follow_up_statuses?: Array<"pending" | "completed">;
  states?: string[];
  cities?: string[];
  discoms?: string[];
  divisions?: string[];
  circles?: string[];
  created_bys?: Array<{ id: string; label: string }>;
  updated_bys?: Array<{ id: string; label: string }>;
  [key: string]: unknown;
}

export interface ContactListFilters {
  search?: string;
  company_id?: string;
  company_name?: string;
  contact_type?: FollowUpContactType;
  source?: "file" | "form" | null;
  assigned_to?: string;
  unassigned?: boolean;
  designation?: string;
  city?: string;
  state?: string;
  created_by?: string;
  created_by_name?: string;
  updated_by?: string;
  updated_by_name?: string;
  updated_at?: string;
  follow_up_status?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface CreateContactInput {
  name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  notes?: string | null;
  description?: string | null;
  company_id?: string | null;
  emails: string[];
  phone_numbers: string[];
  designation?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  circle?: string | null;
  division?: string | null;
  sub_division?: string | null;
  subdivision?: string | null;
  discom?: string | null;
  follow_up_status?: string | null;
  metadata?: ContactMetadata | null;
  accessibility?: string[] | null;
  attachments?: File[] | null;
  address?: ContactAddress | null;
  company_details?: CompanyDetails | null;
  contact_type?: "my_contact" | "organization" | "orgnization" | null;
  source?: "file" | "form" | null;
  status?: FollowUpStatus | null;
  follow_up_type?: FollowUpType | null;
  title?: string | null;
  files?: string[] | null;
  follow_up_date?: string | null;
  next_follow_up_date?: string | null;
  closing_date?: string | null;
}

export interface UpdateContactInput extends Partial<CreateContactInput> {
  id: string;
}

export interface UpdateContactFollowUpStatusInput {
  id: string;
  follow_up_status: string;
}

export interface BulkDeleteContactsInput {
  ids: string[];
  contact_type?: string;
}

export interface BulkDeleteContactsResult {
  deleted: number;
  failed: Array<{ id: string; reason: string }>;
  [key: string]: unknown;
}

export interface ContactsListResult {
  success: boolean;
  data: {
    contacts: Contact[];
    pagination?: PaginationMeta;
  };
  message?: string;
  meta?: {
    pagination?: PaginationMeta;
    requestId?: string;
  };
}

export interface ContactImportInput {
  file: File;
  contact_type?: "my_contact" | "organization" | "orgnization";
  sheet_name?: string;
  dry_run?: boolean;
}

export interface ContactImportError {
  row?: number;
  row_number?: number;
  field?: string;
  message: string;
  [key: string]: unknown;
}

export interface ContactImportResult {
  imported?: number;
  imported_count?: number;
  created?: number;
  updated?: number;
  failed?: number;
  failed_count?: number;
  skipped?: number;
  errors?: ContactImportError[];
  summary?: Record<string, unknown>;
  [key: string]: unknown;
}

type ContactResponse = ApiResponse<Contact>;
type ContactFollowUpResponse = ApiResponse<ContactFollowUp>;
type ContactListResponse = ApiResponse<Contact[]>;
type ContactCountResponse = ApiResponse<{ count: number }>;
type ContactSummaryResponse = ApiResponse<ContactSummary>;
type BulkDeleteContactsResponse = ApiResponse<BulkDeleteContactsResult>;
type ContactImportResponse = ApiResponse<ContactImportResult>;

const contactKeys = {
  all: ["contact"] as const,
  list: (filters: ContactListFilters) => ["contact", "list", filters] as const,
  count: (filters: ContactListFilters) => ["contact", "count", filters] as const,
  summary: ["contact", "summary"] as const,
  importOptions: ["contact", "import-options"] as const,
  detail: (id: string) => ["contact", "detail", id] as const,
  followUps: (
    id: string,
    filters?: Pick<ContactListFilters, "contact_type"> & { limit?: number },
  ) => ["contact", "follow-ups", id, filters?.contact_type ?? null, filters?.limit ?? null] as const,
};

const normalizeString = (value: string) => value.trim().toLowerCase();

const cleanQueryParams = (params: ContactListFilters = {}) =>
  Object.fromEntries(
    Object.entries(params)
      .map(([key, value]) => [
        key,
        typeof value === "string" ? value.trim() : value,
      ])
      .filter(([, value]) => value !== undefined && value !== null && value !== ""),
  ) as ContactListFilters;

const cleanContactValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value
      .map((item) => cleanContactValue(item))
      .filter((item) => item !== undefined && item !== null && item !== "");
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .map(([key, nestedValue]) => [key, cleanContactValue(nestedValue)])
        .filter(([, nestedValue]) => nestedValue !== undefined),
    );
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  }

  return value;
};

const cleanContactPayload = <T extends Record<string, unknown>>(
  input: Record<string, unknown>,
): T =>
  Object.fromEntries(
    Object.entries(input)
      .map(([key, value]) => [key, cleanContactValue(value)])
      .filter(([, value]) => value !== undefined),
  ) as T;

type ContactPayloadInput = Omit<UpdateContactInput, "id"> | CreateContactInput;

const normalizeContactPayload = (
  input: ContactPayloadInput,
): Record<string, unknown> => {
  const {
    name,
    first_name,
    company_name,
    company_id,
    emails,
    phone_numbers,
    designation,
    notes,
    description,
    contact_type,
    metadata,
    accessibility,
    source,
    city,
    state,
    pin_code,
    address,
    attachments,
  } = input;

  const normalizedAddress =
    address ??
    (city !== undefined || state !== undefined || pin_code !== undefined
      ? { city, state, pin_code }
      : undefined);

  return {
    name: name ?? first_name,
    company_name,
    company_id,
    emails,
    phone_numbers,
    designation,
    notes: notes ?? description,
    contact_type,
    metadata,
    accessibility,
    source,
    ...(attachments !== undefined ? { attachments } : {}),
    ...(normalizedAddress !== undefined ? { address: normalizedAddress } : {}),
  };
};

const buildContactImportFormData = (input: ContactImportInput): FormData => {
  const formData = new FormData();
  formData.append("file", input.file);

  if (input.contact_type) {
    formData.append("contact_type", input.contact_type);
  }

  if (typeof input.dry_run === "boolean") {
    formData.append("dry_run", String(input.dry_run));
  }

  if (input.sheet_name) {
    formData.append("sheet_name", input.sheet_name);
  }

  return formData;
};

const invalidateContactQueries = async (
  queryClient: ReturnType<typeof useQueryClient>,
) => {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: contactKeys.all }),
    queryClient.invalidateQueries({ queryKey: contactKeys.summary }),
  ]);
};

const handleMutationError = (error: unknown, fallbackMessage: string) => {
  const { mainMessage, parameterMessages } = formatErrorForToast(error);
  toast.error(mainMessage || fallbackMessage);
  if (parameterMessages.length > 0) {
    setTimeout(() => {
      parameterMessages.forEach((message) => {
        toast.error(message, { duration: 4000 });
      });
    }, 100);
  }
};

const ensureSuccessfulResponse = <T>(response: ApiResponse<T>, fallbackMessage: string) => {
  if (response.success === false) {
    throw new Error(response.message?.trim() || fallbackMessage);
  }

  return response;
};

const parseContactFollowUpItems = (data: unknown): ContactFollowUp[] => {
  if (Array.isArray(data)) {
    return data.filter((item): item is ContactFollowUp => Boolean(item) && typeof item === "object");
  }

  if (data && typeof data === "object") {
    const candidate = data as Record<string, unknown>;
    const nestedCollections = [
      candidate.follow_ups,
      candidate.followUps,
      candidate.items,
      candidate.data,
      candidate.results,
      candidate.rows,
    ];

    for (const collection of nestedCollections) {
      if (Array.isArray(collection)) {
        return collection.filter((item): item is ContactFollowUp => Boolean(item) && typeof item === "object");
      }
    }
  }

  return [];
};

const normalizeFollowUpPayload = (
  input: Omit<CreateContactFollowUpInput, "contactId">,
): Record<string, unknown> => ({
  contact_type: input.contact_type,
  status: input.status,
  follow_up_type: input.follow_up_type,
  title: input.title,
  description: input.description,
  files: input.files,
  follow_up_date: input.follow_up_date,
  next_follow_up_date: input.next_follow_up_date,
  closing_date: input.closing_date,
});

const withContactQueryErrorToast = async <T>(
  action: () => Promise<T>,
  fallbackMessage: string,
) => {
  try {
    return await action();
  } catch (error) {
    handleMutationError(error, fallbackMessage);
    throw error;
  }
};

const getContactImportCounts = (result?: ContactImportResult | null) => {
  const importedCount = Number(
    result?.imported_count ?? result?.imported ?? result?.created ?? 0,
  );
  const failedCount = Number(result?.failed_count ?? result?.failed ?? 0);

  return { importedCount, failedCount };
};

const formatContactImportError = (error?: ContactImportError) => {
  const message = error?.message?.trim();
  if (!message) return "";

  const row = error?.row_number ?? error?.row;
  return row ? `Row ${row}: ${message}` : message;
};

const getContactImportPrimaryMessage = (
  response: ContactImportResponse,
) => {
  const result = response.data;
  const { importedCount, failedCount } = getContactImportCounts(result);
  const firstError = formatContactImportError(
    result?.errors?.find((error) => error.message?.trim()),
  );

  if (importedCount > 0 && failedCount === 0) {
    return {
      type: "success" as const,
      message:
        response.message?.trim() ||
        `Imported ${importedCount} contact${importedCount === 1 ? "" : "s"} successfully.`,
    };
  }

  if (importedCount > 0 && failedCount > 0) {
    return {
      type: "error" as const,
      message: firstError
        ? `Imported ${importedCount} contact${importedCount === 1 ? "" : "s"}, but ${failedCount} row${failedCount === 1 ? "" : "s"} failed. ${firstError}`
        : `Imported ${importedCount} contact${importedCount === 1 ? "" : "s"}, but ${failedCount} row${failedCount === 1 ? "" : "s"} failed.`,
    };
  }

  if (failedCount > 0) {
    return {
      type: "error" as const,
      message: firstError
        ? `Import failed for ${failedCount} row${failedCount === 1 ? "" : "s"}. ${firstError}`
        : `Import failed for ${failedCount} row${failedCount === 1 ? "" : "s"}.`,
    };
  }

  if (firstError) {
    return {
      type: "error" as const,
      message: firstError,
    };
  }

  return {
    type: "success" as const,
    message: response.message?.trim() || "Contacts imported successfully",
  };
};

export const useGetAllContactsQuery = (
  filters: ContactListFilters = {},
  options?: { enabled?: boolean },
) => {
  const queryFilters = cleanQueryParams(filters);

  return useQuery({
    queryKey: contactKeys.list(queryFilters),
    queryFn: async (): Promise<ContactsListResult> =>
      withContactQueryErrorToast(async () => {
        const { data } = await api.get<ContactListResponse>(
          contactEndpoints.GET_ALL_CONTACTS,
          { params: queryFilters },
        );
        const response = ensureSuccessfulResponse(data, "Failed to fetch contacts");
        return {
          success: response.success,
          message: response.message,
          meta: response.meta,
          data: {
            contacts: Array.isArray(response.data) ? response.data : [],
            pagination: response.meta?.pagination,
          },
        };
      }, "Failed to fetch contacts"),
    staleTime: 30_000,
    placeholderData: (previous) => previous,
    enabled: options?.enabled ?? true,
    gcTime: 30_000,
    throwOnError: false,
    retry: false,
  });
};

export const useGetMyContactsQuery = (
  filters: ContactListFilters = {},
  options?: { enabled?: boolean },
) => {
  const queryFilters = cleanQueryParams({
    ...filters,
    contact_type: "my_contact",
  } as ContactListFilters & { contact_type?: string });

  return useQuery({
    queryKey: contactKeys.list(queryFilters),
    queryFn: async (): Promise<ContactsListResult> =>
      withContactQueryErrorToast(async () => {
        const { data } = await api.get<ContactListResponse>(
          contactEndpoints.GET_MY_CONTACTS,
          {
            params: Object.fromEntries(
              Object.entries(queryFilters).filter(([key]) => key !== "contact_type"),
            ),
          },
        );
        const response = ensureSuccessfulResponse(data, "Failed to fetch my contacts");
        return {
          success: response.success,
          message: response.message,
          meta: response.meta,
          data: {
            contacts: Array.isArray(response.data) ? response.data : [],
            pagination: response.meta?.pagination,
          },
        };
      }, "Failed to fetch my contacts"),
    staleTime: 30_000,
    placeholderData: (previous) => previous,
    enabled: options?.enabled ?? true,
    gcTime: 30_000,
    throwOnError: false,
    retry: false,
  });
};

export const useGetContactsCountQuery = (filters: ContactListFilters = {}) => {
  const queryFilters = cleanQueryParams(filters);

  return useQuery({
    queryKey: contactKeys.count(queryFilters),
    queryFn: async () =>
      withContactQueryErrorToast(async () => {
        const { data } = await api.get<ContactCountResponse>(
          contactEndpoints.GET_CONTACTS_COUNT,
          { params: queryFilters },
        );
        const response = ensureSuccessfulResponse(data, "Failed to fetch contact count");
        return response.data.count ?? 0;
      }, "Failed to fetch contact count"),
    staleTime: 30_000,
    throwOnError: false,
    retry: false,
  });
};

export const useGetContactSummaryQuery = () =>
  useQuery({
    queryKey: contactKeys.summary,
    queryFn: async () =>
      withContactQueryErrorToast(async () => {
        const { data } = await api.get<ContactSummaryResponse>(
          contactEndpoints.GET_CONTACT_SUMMARY,
        );
        const response = ensureSuccessfulResponse(data, "Failed to fetch contact summary");
        return response.data;
      }, "Failed to fetch contact summary"),
    staleTime: 60_000,
    throwOnError: false,
    retry: false,
  });

export const useGetContactImportOptionsQuery = () =>
  useQuery({
    queryKey: contactKeys.importOptions,
    queryFn: async () => ({
      types: ["follow_up", "lead", "customer"],
      follow_up_statuses: ["pending", "completed"],
    }),
    staleTime: Infinity,
  });

export const useGetContactByIdQuery = (
  id: string | null | undefined,
  filters?: Pick<ContactListFilters, "contact_type">,
) =>
  useQuery({
    queryKey: [...contactKeys.detail(id ?? ""), filters?.contact_type ?? null],
    queryFn: async () =>
      withContactQueryErrorToast(async () => {
        if (!id) throw new Error("Contact ID is required");
        const { data } = await api.get<ContactResponse>(
          contactEndpoints.GET_CONTACT_BY_ID(id),
          {
            params: cleanQueryParams({
              contact_type: filters?.contact_type,
            }),
          },
        );
        const response = ensureSuccessfulResponse(data, "Failed to fetch contact details");
        return response.data;
      }, "Failed to fetch contact details"),
    enabled: !!id,
    staleTime: 30_000,
    throwOnError: false,
    retry: false,
  });

export const useInfiniteContactFollowUpsQuery = (
  id: string | null | undefined,
  filters?: Pick<ContactListFilters, "contact_type"> & { limit?: number },
) =>
  useInfiniteQuery({
    queryKey: contactKeys.followUps(id ?? "", filters),
    initialPageParam: 1,
    queryFn: async ({ pageParam }): Promise<ContactFollowUpsPage> =>
      withContactQueryErrorToast(async () => {
        if (!id) throw new Error("Contact ID is required");
        const { data } = await api.get<ApiResponse<unknown>>(
          filters?.contact_type === "lead"
            ? contactEndpoints.GET_LEAD_FOLLOW_UPS(id)
            : contactEndpoints.GET_CONTACT_FOLLOW_UPS(id),
          {
            params: cleanQueryParams({
              contact_type: filters?.contact_type,
              page: pageParam as number,
              limit: filters?.limit ?? 10,
            }),
          },
        );
        const response = ensureSuccessfulResponse(data, "Failed to fetch contact follow ups");
        return {
          items: parseContactFollowUpItems(response.data),
          pagination: response.meta?.pagination,
        };
      }, "Failed to fetch contact follow ups"),
    getNextPageParam: (lastPage) => {
      if (!lastPage.pagination?.hasNext) return undefined;
      return lastPage.pagination.page + 1;
    },
    enabled: !!id,
    staleTime: 30_000,
    throwOnError: false,
    retry: false,
  });

export const useGetFollowUpByIdQuery = (id: string | null | undefined) =>
  useQuery({
    queryKey: ["contact", "follow-up", "detail", id ?? ""],
    queryFn: async () =>
      withContactQueryErrorToast(async () => {
        if (!id) throw new Error("Follow up ID is required");
        const { data } = await api.get<ContactFollowUpResponse>(
          contactEndpoints.GET_FOLLOW_UP_BY_ID(id),
        );
        const response = ensureSuccessfulResponse(data, "Failed to fetch follow up details");
        return response.data;
      }, "Failed to fetch follow up details"),
    enabled: !!id,
    staleTime: 30_000,
    throwOnError: false,
    retry: false,
  });

export const useCreateContactMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateContactInput) => {
      const { attachments: files, ...rest } = input;
      const normalizedRest = normalizeContactPayload(rest);
      const cleanedPayload = cleanContactPayload<Record<string, unknown>>(
        normalizedRest as unknown as Record<string, unknown>,
      );
      if (files && files.length > 0) {
        toast.error("Contact attachments are not supported by the current API.");
      }

      const { data } = await api.post<ContactResponse>(
        contactEndpoints.CREATE_CONTACT,
        cleanedPayload,
      );
      return ensureSuccessfulResponse(data, "Failed to create contact");
    },
    onSuccess: async (data) => {
      toast.success(data.message || "Contact created successfully");
      await invalidateContactQueries(queryClient);
    },
    onError: (error: unknown) => {
      handleMutationError(error, "Failed to create contact");
    },
  });
};

export const useUpdateContactMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, attachments: files, ...input }: UpdateContactInput) => {
      const normalizedRest = normalizeContactPayload(input);
      const cleanedPayload = cleanContactPayload<Record<string, unknown>>(
        normalizedRest as unknown as Record<string, unknown>,
      );
      if (files && files.length > 0) {
        toast.error("Contact attachments are not supported by the current API.");
      }

      const { data } = await api.patch<ContactResponse>(
        contactEndpoints.UPDATE_CONTACT(id),
        cleanedPayload,
      );
      return ensureSuccessfulResponse(data, "Failed to update contact");
    },
    onSuccess: async (data, variables) => {
      toast.success(data.message || "Contact updated successfully");
      await Promise.all([
        invalidateContactQueries(queryClient),
        queryClient.invalidateQueries({
          queryKey: contactKeys.detail(variables.id),
        }),
      ]);
    },
    onError: (error: unknown) => {
      handleMutationError(error, "Failed to update contact");
    },
  });
};

export const useCreateContactFollowUpMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ contactId, ...input }: CreateContactFollowUpInput) => {
      const normalizedPayload = normalizeFollowUpPayload(input);
      const cleanedPayload = cleanContactPayload<Record<string, unknown>>(normalizedPayload);
      const { data } = await api.post<ContactFollowUpResponse>(
        input.contact_type === "lead"
          ? contactEndpoints.CREATE_LEAD_FOLLOW_UP(contactId)
          : contactEndpoints.CREATE_CONTACT_FOLLOW_UP(contactId),
        cleanedPayload,
      );
      return ensureSuccessfulResponse(data, "Failed to save follow up");
    },
    onSuccess: async (data, variables) => {
      toast.success(data.message || "Follow up saved successfully");
      await Promise.all([
        invalidateContactQueries(queryClient),
        queryClient.invalidateQueries({
          queryKey: contactKeys.detail(variables.contactId),
        }),
        queryClient.invalidateQueries({
          queryKey: contactKeys.followUps(variables.contactId),
        }),
        queryClient.invalidateQueries({
          queryKey: ["sales-import"],
        }),
      ]);
    },
    onError: (error: unknown) => {
      handleMutationError(error, "Failed to save follow up");
    },
  });
};

export const useBulkDeleteContactsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: BulkDeleteContactsInput) => {
      const { data } = await api.delete<BulkDeleteContactsResponse>(
        contactEndpoints.BULK_DELETE_CONTACTS,
        { data: input },
      );
      return ensureSuccessfulResponse(data, "Failed to delete contacts");
    },
    onSuccess: async (data) => {
      toast.success(data.message || "Contacts deleted successfully");
      await invalidateContactQueries(queryClient);
    },
    onError: (error: unknown) => {
      handleMutationError(error, "Failed to delete contacts");
    },
  });
};

export const useImportContactsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ContactImportInput) => {
      const formData = buildContactImportFormData(input);
      const { data } = await api.post<ContactImportResponse>(
        contactEndpoints.IMPORT_CONTACTS,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return ensureSuccessfulResponse(data, "Failed to import contacts");
    },
    onSuccess: async (data) => {
      const result = data.data;
      const { importedCount } = getContactImportCounts(result);
      const primaryFeedback = getContactImportPrimaryMessage(data);

      if (primaryFeedback.type === "success") {
        toast.success(primaryFeedback.message);
      } else {
        toast.error(primaryFeedback.message);
      }

      if ((result?.errors?.length ?? 0) > 1) {
        result.errors
          ?.slice(1)
          .map((error) => formatContactImportError(error))
          .filter(Boolean)
          .forEach((message) => {
            toast.error(message as string, { duration: 5000 });
          });
      }

      if (importedCount > 0) {
        await invalidateContactQueries(queryClient);
        await queryClient.invalidateQueries({ queryKey: contactKeys.importOptions });
      }
    },
    onError: (error: unknown) => {
      handleMutationError(error, "Failed to import contacts");
    },
  });
};

export const useUpdateContactTypeMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, type }: { id: string; type: string }) => {
      const { data } = await api.patch<ContactResponse>(
        contactEndpoints.UPDATE_CONTACT(id),
        { type: normalizeString(type) },
      );
      return ensureSuccessfulResponse(data, "Failed to update contact type");
    },
    onSuccess: async (data, variables) => {
      toast.success(data.message || "Contact type updated successfully");
      await Promise.all([
        invalidateContactQueries(queryClient),
        queryClient.invalidateQueries({
          queryKey: contactKeys.detail(variables.id),
        }),
      ]);
    },
    onError: (error: unknown) => {
      handleMutationError(error, "Failed to update contact type");
    },
  });
};

export const useTransferContactToLeadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      contactIds,
      contactType,
    }: {
      contactIds: string[];
      contactType: "organization" | "my_contact";
    }) => {
      const { data } = await api.post<ApiResponse<{ requested_count: number; transferred_count: number; skipped_count: number }>>(
        leadEndpoints.TRANSFER,
        { contact_ids: contactIds, contact_type: contactType },
      );
      if (data.success === false) throw new Error(data.message?.trim() || "Failed to transfer contacts to leads");
      return data.data;
    },
    onSuccess: async (data) => {
      toast.success(`${data.transferred_count} contact${data.transferred_count === 1 ? "" : "s"} transferred to leads${data.skipped_count > 0 ? `, ${data.skipped_count} skipped` : ""}`);
      await Promise.all([
        invalidateContactQueries(queryClient),
        queryClient.invalidateQueries({ queryKey: ["sales-import"] }),
      ]);
    },
    onError: (error: unknown) => {
      handleMutationError(error, "Failed to transfer contacts to leads");
    },
  });
};

export const useUpdateContactFollowUpStatusMutation = () => {  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      follow_up_status,
    }: UpdateContactFollowUpStatusInput) => {
      const { data } = await api.patch<ContactResponse>(
        contactEndpoints.UPDATE_CONTACT(id),
        { follow_up_status: normalizeString(follow_up_status) },
      );
      return ensureSuccessfulResponse(data, "Failed to update follow up status");
    },
    onSuccess: async (data, variables) => {
      toast.success(data.message || "Follow up status updated successfully");
      await Promise.all([
        invalidateContactQueries(queryClient),
        queryClient.invalidateQueries({
          queryKey: contactKeys.detail(variables.id),
        }),
        queryClient.invalidateQueries({
          queryKey: contactKeys.followUps(variables.id),
        }),
      ]);
    },
    onError: (error: unknown) => {
      handleMutationError(error, "Failed to update follow up status");
    },
  });
};
