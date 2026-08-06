import React, { useEffect, useMemo, useState } from "react";
import ActivityComments, { type Comment } from "@/pages/Project/ActivityComments";
import {
  useCreateCommentMutation,
  useGetCommentsQuery,
} from "@/services/operations/project/api";
import { uploadCommentAudio } from "@/components/core/comments/uploadCommentAudio";
import { uploadCommentFile } from "@/components/core/comments/uploadCommentFile";

interface FollowUpCommentsWrapperProps {
  followUpId: string;
}

interface FollowUpCommentsResponse {
  data?: Comment[];
  meta?: {
    pagination?: {
      hasNext?: boolean;
      total?: number;
    };
  };
}

const FollowUpCommentsWrapper: React.FC<FollowUpCommentsWrapperProps> = ({ followUpId }) => {
  const [page, setPage] = useState(1);
  const [comments, setComments] = useState<Comment[]>([]);
  const limit = 10;

  const { data, isFetching, refetch } = useGetCommentsQuery({
    entity_name: "follow_up",
    entity_id: followUpId,
    page,
    limit,
  }) as {
    data?: FollowUpCommentsResponse;
    isFetching: boolean;
    refetch: () => Promise<unknown>;
  };

  const { mutateAsync: createComment } = useCreateCommentMutation();
  const apiData = data?.data;
  const meta = data?.meta?.pagination;
  const normalizedComments = useMemo<Comment[]>(
    () =>
      Array.isArray(apiData)
        ? [...apiData].reverse().map((comment: any) => ({
            id: comment.id,
            message: comment.content,
            created_by: comment.author_name || "Unknown",
            created_by_id: comment.author_id,
            created_at: comment.created_at,
            author_avatar_url: comment.author_avatar_url || null,
            audio: comment.audio || null,
            files: Array.isArray(comment.files) ? comment.files : [],
          }))
        : [],
    [apiData],
  );

  useEffect(() => {
    setPage(1);
    setComments([]);
  }, [followUpId]);

  useEffect(() => {
    if (!Array.isArray(apiData)) {
      if (page === 1 && comments.length > 0) {
        setComments([]);
      }
      return;
    }

    if (page === 1) {
      setComments(normalizedComments);
      return;
    }

    setComments((prev) => {
      const merged = [...normalizedComments, ...prev];
      const seen = new Set<string>();
      return merged.filter((comment) => {
        if (seen.has(comment.id)) return false;
        seen.add(comment.id);
        return true;
      });
    });
  }, [apiData, comments.length, normalizedComments, page]);

  const loadMore = () => {
    if (meta?.hasNext && !isFetching) {
      setPage((prev) => prev + 1);
    }
  };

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
          entityId: followUpId,
          entityName: "follow_up",
          file: audioFile,
          durationSeconds: audioDurationSeconds,
        })
      : undefined;

    const uploadedFiles = files?.length
      ? await Promise.all(
          files.map((file) =>
            uploadCommentFile({
              entityId: followUpId,
              entityName: "follow_up",
              file,
            }),
          ),
        )
      : undefined;

    setPage(1);
    setComments([]);

    await createComment({
      entity_name: "follow_up",
      entity_id: followUpId,
      comment: message.trim() ? message.trim() : undefined,
      audio,
      files: uploadedFiles,
    });

    await refetch();
  };

  return (
    <ActivityComments
      comments={comments}
      loadMore={loadMore}
      hasMore={Boolean(meta?.hasNext)}
      isLoadingMore={isFetching}
      onSend={handleSend}
      total={meta?.total}
    />
  );
};

export default FollowUpCommentsWrapper;
