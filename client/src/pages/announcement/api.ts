import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import appToast from "@/components/common/toast";
import { api, getErrorMessage } from "@/services/api";
import { uploadDocumentFile } from "@/services/operations/documentAPI";
import type { CommentAudioPayload } from "@/types/comment";
import { formatErrorForToast } from "@/utils/errorFormatter";

export type AnnouncementPriority = "low" | "normal" | "high";

export interface AnnouncementAuthor {
  id: string | null;
  name: string | null;
  email: string | null;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  visibility_type: "all" | "targeted";
  audience: {
    match_type?: string;
    roles?: string[];
    departments?: string[];
    user_ids?: string[];
  };
  files: string[];
  priority: AnnouncementPriority;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_by: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
  creator: AnnouncementAuthor;
  updater: AnnouncementAuthor | null;
  creator_name: string;
}

export interface AnnouncementListResponse {
  success?: boolean;
  data?: AnnouncementItem[];
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext?: boolean;
      hasPrev?: boolean;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    };
  };
  message?: string;
}

export interface AnnouncementCommentResponseItem {
  id: string;
  content: string | null;
  created_by: string;
  created_at: string;
  audio?: CommentAudioPayload | null;
  files?: string[] | null;
  author?: {
    id?: string | null;
    name?: string | null;
    avatar_url?: string | null;
  } | null;
  author_name: string,
  author_avatar_url: string,
}

export interface AnnouncementCommentsResponse {
  success?: boolean;
  data?: AnnouncementCommentResponseItem[];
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

export interface CreateAnnouncementInput {
  title: string;
  content: string;
  priority?: AnnouncementPriority;
  visibility_type: "all";
  files?: string[];
}

export interface UpdateAnnouncementInput {
  announcementId: string;
  title?: string;
  content?: string;
  priority?: AnnouncementPriority;
  visibility_type?: "all" | "targeted";
  files?: string[];
}

export async function uploadAnnouncementFile(file: File): Promise<string> {
  const document = await uploadDocumentFile({
    file,
    usage: "announcement_file",
  });

  return document.file_path;
}

export const useInfiniteAnnouncementsQuery = ({
  limit,
  search,
  priority,
}: {
  limit: number;
  search?: string;
  priority?: AnnouncementPriority | "all";
}) => {
  const normalizedSearch = search?.trim() || undefined;
  const normalizedPriority =
    priority && priority !== "all" ? priority : undefined;

  return useInfiniteQuery({
    queryKey: ["announcements", "infinite", limit, normalizedSearch, normalizedPriority],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get<AnnouncementListResponse>("/announcements", {
        params: {
          page: pageParam,
          limit,
          search: normalizedSearch,
          priority: normalizedPriority,
          sortBy: "created_at",
          sortOrder: "desc",
        },
      });

      return data;
    },
    getNextPageParam: (lastPage) => {
      const pagination = lastPage.meta?.pagination;
      if (!pagination?.hasNext) return undefined;
      return pagination.page + 1;
    },
    placeholderData: (previousData) => previousData,
  });
};

export const useAnnouncementCommentsQuery = ({
  announcementId,
  page,
  limit,
}: {
  announcementId: string;
  page: number;
  limit: number;
}) => {
  return useQuery({
    queryKey: ["announcement-comments", announcementId, page, limit],
    queryFn: async () => {
      try {
        const { data } = await api.get<AnnouncementCommentsResponse>("/comments", {
          params: {
            entity_name: "announcement",
            entity_id: announcementId,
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
    enabled: Boolean(announcementId),
    placeholderData: (previousData) => previousData,
    retry: false,
  });
};

export const useCreateAnnouncementCommentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      announcementId,
      comment,
      audio,
      files,
    }: {
      announcementId: string;
      comment?: string;
      audio?: CommentAudioPayload | null;
      files?: string[] | null;
    }) => {
      const { data } = await api.post("/comments", {
        entity_name: "announcement",
        entity_id: announcementId,
        comment,
        audio,
        files,
      });

      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["announcement-comments", variables.announcementId],
      });
      appToast.success("Comment posted");
    },
    onError: (error: unknown) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      appToast.error(mainMessage, parameterMessages[0]);
    },
  });
};

export const useCreateAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateAnnouncementInput) => {
      const { data } = await api.post<{ success?: boolean; data?: AnnouncementItem; message?: string }>(
        "/announcements",
        payload,
      );

      return data;
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      appToast.success(response.message || "Announcement created successfully");
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};

export const useUpdateAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ announcementId, ...payload }: UpdateAnnouncementInput) => {
      const { data } = await api.patch<{ success?: boolean; data?: AnnouncementItem; message?: string }>(
        `/announcements/${announcementId}`,
        payload,
      );

      return data;
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      appToast.success(response.message || "Announcement updated successfully");
    },
    onError: (error: unknown) => {
      appToast.error(getErrorMessage(error));
    },
  });
};
