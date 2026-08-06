import React, { useEffect, useMemo, useState } from "react";
import ActivityComments, { type Comment } from "@/pages/Project/ActivityComments";
import { uploadCommentAudio } from "@/components/core/comments/uploadCommentAudio";
import { uploadCommentFile } from "@/components/core/comments/uploadCommentFile";
import {
  useAnnouncementCommentsQuery,
  useCreateAnnouncementCommentMutation,
  type AnnouncementCommentsResponse,
} from "./api";

interface AnnouncementCommentsWrapperProps {
  announcementId: string;
}

const AnnouncementCommentsWrapper: React.FC<AnnouncementCommentsWrapperProps> = ({
  announcementId,
}) => {
  const [page, setPage] = useState(1);
  const [comments, setComments] = useState<Comment[]>([]);
  const limit = 10;

  const { data, isFetching } = useAnnouncementCommentsQuery({
    announcementId,
    page,
    limit,
  }) as { data?: AnnouncementCommentsResponse; isFetching: boolean };

  const { mutateAsync: createComment } = useCreateAnnouncementCommentMutation();
  const apiData = data?.data;
  const meta = data?.meta?.pagination;
  const normalizedComments = useMemo<Comment[]>(
    () =>
      Array.isArray(apiData)
        ? [...apiData].reverse().map((comment) => ({
            id: comment.id,
            message: comment.content ?? "",
            created_by: comment.author_name || "Unknown",
            created_by_id: comment.created_by,
            created_at: comment.created_at,
            author_avatar_url: comment.author_avatar_url || null,
            audio: comment.audio ?? null,
            files: Array.isArray(comment.files) ? comment.files : [],
          }))
        : [],
    [apiData],
  );

  useEffect(() => {
    setPage(1);
    setComments([]);
  }, [announcementId]);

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

    setComments((previousComments) => {
      const mergedComments = [...normalizedComments, ...previousComments];
      const seen = new Set<string>();

      return mergedComments.filter((comment) => {
        if (seen.has(comment.id)) return false;
        seen.add(comment.id);
        return true;
      });
    });
  }, [apiData, comments.length, normalizedComments, page]);

  const loadMore = () => {
    if (meta?.hasNext && !isFetching) {
      setPage((previousPage) => previousPage + 1);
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
          entityId: announcementId,
          entityName: "announcement",
          file: audioFile,
          durationSeconds: audioDurationSeconds,
        })
      : undefined;
    const uploadedFiles = files?.length
      ? await Promise.all(
          files.map((file) =>
            uploadCommentFile({
              entityId: announcementId,
              entityName: "announcement",
              file,
            }),
          ),
        )
      : undefined;

    const response = await createComment({
      announcementId,
      comment: message.trim() ? message.trim() : undefined,
      audio,
      files: uploadedFiles,
    });

    if (response?.data) {
      const c = response.data as any;
      const newComment: Comment = {
        id: c.id,
        message: c.content ?? c.comment ?? message.trim() ?? "",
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
      loadMore={loadMore}
      hasMore={meta?.hasNext ?? false}
      isLoadingMore={isFetching}
      onSend={handleSend}
      total={meta?.total}
    />
  );
};

export default AnnouncementCommentsWrapper;
