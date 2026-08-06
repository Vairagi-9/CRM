import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import appToast from "@/components/common/toast";
import { formatErrorForToast } from "@/utils/errorFormatter";
import { api } from "../api";
import { documentEndpoints } from "../endpoints";

import type { AppDocument, ListDocumentsFilters, UploadDocumentInput } from "@/types/document";

// Re-export for consumers — use AppDocument to avoid collision with browser's global Document
export type { AppDocument, ListDocumentsFilters, UploadDocumentInput };

type DocumentListResponse = {
  success: boolean;
  data: AppDocument[];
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
};


// ─── Helpers ──────────────────────────────────────────────────────────────────

function showFormattedError(error: unknown) {
  const { mainMessage, parameterMessages } = formatErrorForToast(error);
  appToast.error(mainMessage);
  if (parameterMessages.length > 0) {
    setTimeout(() => parameterMessages.forEach((m) => appToast.error(m)), 100);
  }
}

// ─── Queries ──────────────────────────────────────────────────────────────────

// ─── Total count query (page 1, limit 1) — for chart total without loading all pages ───
export const useDocumentsTotalQuery = (filters: ListDocumentsFilters = {}) =>
  useQuery({
    queryKey: ["documents", "total", filters],
    queryFn: async () => {
      const { data } = await api.get<DocumentListResponse>(documentEndpoints.LIST_DOCUMENTS, {
        params: { ...filters, page: 1, limit: 1 },
      });
      return data.meta?.pagination?.total ?? 0;
    },
    staleTime: 30_000,
  });

export const useListDocumentsQuery = (filters: ListDocumentsFilters = {}, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ["documents", "list", filters],
    queryFn: async () => {
      const { data } = await api.get<DocumentListResponse>(
        documentEndpoints.LIST_DOCUMENTS,
        { params: filters }
      );
      return data.data;
    },
    staleTime: 30_000,
    enabled: options?.enabled ?? true,
  });
};

export const useInfiniteDocumentsQuery = (
  filters: ListDocumentsFilters = {},
  limit = 50,
) => {
  return useInfiniteQuery({
    queryKey: ["documents", "infinite", filters, limit],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get<DocumentListResponse>(documentEndpoints.LIST_DOCUMENTS, {
        params: {
          ...filters,
          page: pageParam,
          limit,
        },
      });
      return data;
    },
    getNextPageParam: (lastPage) => {
      const pagination = lastPage.meta?.pagination;
      if (!pagination?.hasNext) return undefined;
      return pagination.page + 1;
    },
    staleTime: 30_000,
  });
};

export const useGetDocumentByIdQuery = (id: string | null | undefined) => {
  return useQuery({
    queryKey: ["documents", "detail", id],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: AppDocument }>(
        documentEndpoints.GET_DOCUMENT_BY_ID(id!)
      );
      return data.data;
    },
    enabled: !!id,
  });
};

export const useGetDownloadUrlQuery = (id: string | null | undefined) => {
  return useQuery({
    queryKey: ["documents", "download-url", id],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: { downloadUrl: string; document: AppDocument } }>(
        documentEndpoints.GET_DOWNLOAD_URL(id!)
      );
      return data.data;
    },
    enabled: !!id,
    staleTime: 0,
  });
};

export async function uploadDocumentFile({
  file,
  project_id,
  company_id,
  order_id,
  ticket_id,
  activities_id,
  task_id,
  usage,
}: UploadDocumentInput): Promise<AppDocument> {
  const { data: urlData } = await api.post<{
    success: boolean;
    data: { uploadUrl: string; file_key: string };
  }>(documentEndpoints.GET_UPLOAD_URL, {
    file_name: file.name,
    file_type: file.type || undefined,
    file_size: file.size,
    order_id,
    project_id,
    company_id,
    ticket_id,
    activities_id,
    task_id,
    usage,
  });

  const { uploadUrl, file_key } = urlData.data;

  const uploadResponse = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });

  if (!uploadResponse.ok) {
    throw new Error("Failed to upload file to AWS");
  }

  const { data: completeData } = await api.post<{ success: boolean; data: AppDocument }>(
    documentEndpoints.COMPLETE_UPLOAD,
    {
      file_name: file.name,
      file_type: file.type || undefined,
      file_size: file.size,
      file_key,
      order_id,
      project_id,
      company_id,
      ticket_id,
      activities_id,
      task_id,
      usage,
    }
  );

  return completeData.data;
}

export const useGetDocumentsByIdsQuery = (documentIds: string[] = []) => {
  const uniqueIds = Array.from(new Set(documentIds.filter(Boolean)));

  return useQuery({
    queryKey: ["documents", "by-ids", uniqueIds],
    queryFn: async () => {
      const responses = await Promise.all(
        uniqueIds.map(async (id) => {
          const { data } = await api.get<{ success: boolean; data: AppDocument }>(
            documentEndpoints.GET_DOCUMENT_BY_ID(id),
          );
          return data.data;
        }),
      );

      return responses;
    },
    enabled: uniqueIds.length > 0,
    staleTime: 30_000,
  });
};

export const useGetDocumentsByPathsQuery = (paths: string[] = []) => {
  const uniquePaths = Array.from(new Set(paths.filter(Boolean)));

  return useQuery({
    queryKey: ["documents", "by-paths", uniquePaths],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: AppDocument[] }>(
        documentEndpoints.LIST_DOCUMENTS,
        {
          params: {
            file_paths: uniquePaths.join(","),
            include_system_files: true,
            limit: 100,
          },
        },
      );
      return data.data ?? [];
    },
    enabled: uniquePaths.length > 0,
    staleTime: 30_000,
  });
};

export const useGetOrderDocumentsQuery = ({ orderId }: { orderId?: string | null }) =>
  useQuery({
    queryKey: ["documents", "order-documents", orderId ?? null],
    queryFn: async () => {
      if (!orderId) return [];
      const { data } = await api.get<{ success: boolean; data: AppDocument[] }>(
        documentEndpoints.LIST_DOCUMENTS,
        { params: { order_id: orderId, include_system_files: true } },
      );
      return data.data ?? [];
    },
    enabled: Boolean(orderId),
    staleTime: 30_000,
  });

export const useGetTaskDocumentsQuery = ({ taskId }: { taskId?: string | null }) =>
  useQuery({
    queryKey: ["documents", "task-documents", taskId ?? null],
    queryFn: async () => {
      if (!taskId) return [];

      const { data } = await api.get<{ success: boolean; data: AppDocument[] }>(
        documentEndpoints.LIST_DOCUMENTS,
        {
          params: { task_id: taskId, include_system_files: true },
        },
      );

      return Array.from(
        new Map(
          (data.data ?? [])
            .filter((document): document is AppDocument => Boolean(document?.id))
            .map((document) => [document.id, document]),
        ).values(),
      );
    },
    enabled: Boolean(taskId),
    staleTime: 30_000,
  });

// ─── Mutations ────────────────────────────────────────────────────────────────

/**
 * Two-step upload:
 * 1. POST /documents/upload-url  → get presigned S3 URL + file_key
 * 2. PUT presignedUrl            → upload file bytes directly to S3
 * 3. POST /documents/complete    → save document record in DB
 */
export const useUploadDocumentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadDocumentFile,
    onSuccess: () => {
      appToast.success("Document uploaded successfully");
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: showFormattedError,
  });
};

export const useDeleteDocumentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ success: boolean; data: { success: boolean } }>(
        documentEndpoints.DELETE_DOCUMENT(id)
      );
      return data;
    },
    onSuccess: () => {
      appToast.success("Document deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: showFormattedError,
  });
};

export const useDownloadDocument = () => {
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.get<{ success: boolean; data: { downloadUrl: string; document: AppDocument } }>(
        `${documentEndpoints.GET_DOWNLOAD_URL(id)}?download=true`
      );
      const { downloadUrl } = data.data;

      return { downloadUrl };
    },
    onSuccess: ({ downloadUrl }) => {
      const a = window.document.createElement("a");
      a.href = downloadUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.style.display = "none";
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
    },
    onError: showFormattedError,
  });
};
