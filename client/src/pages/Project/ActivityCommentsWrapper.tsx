import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import ActivityComments, { type Comment } from "./ActivityComments";
import {
  useGetCommentsQuery,
  useCreateCommentMutation,
  useGetProjectByIdQuery,
} from "@/services/operations/project/api";
import { uploadCommentAudio } from "@/components/core/comments/uploadCommentAudio";
import { uploadCommentFile } from "@/components/core/comments/uploadCommentFile";

interface Props {
  activityId: string;
  mentionableUsers?: Array<{
    id: string;
    full_name: string;
    designation?: string;
    avatar_url?: string | null;
  }>;
}

type CommentResponseItem = {
  id: string;
  content: string | null;
  created_by: string;
  created_at: string;
  audio?: Comment["audio"] | null;
  files?: string[] | null;
  author_id?: string | null;
  author_name?: string | null;
  author_email?: string | null;
  author_avatar_url?: string | null;
  author?: {
    id?: string | null;
    name?: string | null;
    avatar_url?: string | null;
  } | null;
};

type CommentsResponse = {
  data?: CommentResponseItem[];
  meta?: {
    pagination?: {
      hasNext?: boolean;
      total?: number;
    };
  };
};

const ActivityCommentsWrapper: React.FC<Props> = ({
  activityId,
  mentionableUsers = [],
}) => {
  const { projectId } = useParams<{ projectId: string }>();
  const [page, setPage] = useState(1);
  const [comments, setComments] = useState<Comment[]>([]);

  const limit = 10;

  const { data, isFetching } = useGetCommentsQuery({
    entity_id: activityId,
    page,
    limit,
  });
  const { data: projectData } = useGetProjectByIdQuery(projectId);

  const { mutateAsync: createComment } = useCreateCommentMutation();

  const typedData = data as CommentsResponse | undefined;
  const meta = typedData?.meta?.pagination;
  const resolvedMentionableUsers =
    mentionableUsers.length > 0
      ? mentionableUsers
      : (projectData?.data?.assigned_to ?? []);

  useEffect(() => {
    setPage(1);
    setComments([]);
  }, [activityId]);

  /* ================= APPEND ================= */

  useEffect(() => {
    const normalizedComments: Comment[] = [...(typedData?.data ?? [])]
      .reverse()
      .map((c) => ({
        id: c.id,
        message: c.content ?? "",
        created_by: c.author_name ?? c.author?.name ?? "Unknown",
        created_by_id: c.author_id ?? c.created_by,
        created_at: c.created_at,
        author_avatar_url: c.author_avatar_url ?? c.author?.avatar_url ?? null,
        audio: c.audio ?? null,
        files: Array.isArray(c.files) ? c.files : [],
      }));

    if (page === 1) {
      setComments(normalizedComments);
    } else {
      setComments((prev) => {
        const merged = [...normalizedComments, ...prev];
        const seen = new Set<string>();
        return merged.filter((comment) => {
          if (seen.has(comment.id)) return false;
          seen.add(comment.id);
          return true;
        });
      });
    }
  }, [typedData, page]);
 

  /* ================= LOAD MORE ================= */

  const loadMore = () => {
    if (meta?.hasNext && !isFetching) {
      setPage((prev) => prev + 1);
    }
  };

  /* ================= SEND ================= */

  const handleSend = async ({
    message,
    audioFile,
    audioDurationSeconds,
    files,
  }: {
    message: string;
    audioFile?: File | null;
    audioDurationSeconds?: number | null;
    files?: File[];
  }) => {
    const audio = audioFile
      ? await uploadCommentAudio({
          entityId: activityId,
          entityName: "activity",
          file: audioFile,
          durationSeconds: audioDurationSeconds,
        })
      : undefined;
    const uploadedFiles = files?.length
      ? await Promise.all(
          files.map((file) =>
            uploadCommentFile({
              entityId: activityId,
              entityName: "activity",
              file,
            }),
          ),
        )
      : undefined;

    const response = await createComment({
      entity_id: activityId,
      comment: message.trim() ? message.trim() : undefined,
      audio,
      files: uploadedFiles,
    });

    if (response?.data) {
      const c = response.data as CommentResponseItem;
      const newComment: Comment = {
        id: c.id,
        message: c.content ?? (c as any).comment ?? message.trim() ?? "",
        created_by: c.author_name ?? c.author?.name ?? "You",
        created_by_id: c.author_id ?? c.created_by,
        created_at: c.created_at || new Date().toISOString(),
        author_avatar_url: c.author_avatar_url ?? c.author?.avatar_url ?? null,
        audio: c.audio ?? null,
        files: Array.isArray(c.files) ? c.files : [],
      };
      
      setComments((prev) => {
        if (prev.some(existing => existing.id === newComment.id)) return prev;
        return [...prev, newComment];
      });
    }
  };

  return (
    <ActivityComments
      comments={comments}
      mentionableUsers={resolvedMentionableUsers}
      loadMore={loadMore}
      hasMore={meta?.hasNext ?? false}
      isLoadingMore={isFetching}
      onSend={handleSend}
      total={meta?.total}
    />
  );
};

export default ActivityCommentsWrapper;
