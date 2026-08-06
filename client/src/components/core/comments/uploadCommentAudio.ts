import { uploadDocumentFile } from "@/services/operations/documentAPI";
import type { CommentAudioPayload } from "@/types/comment";

interface UploadCommentAudioParams {
  entityId: string;
  entityName: "activity" | "ticket" | "announcement" | "follow_up" | "task";
  file: File;
  durationSeconds?: number | null;
}

export const uploadCommentAudio = async ({
  entityId,
  entityName,
  file,
  durationSeconds,
}: UploadCommentAudioParams): Promise<CommentAudioPayload> => {
  const document = await uploadDocumentFile({
    file,
    usage: "comment_audio",
    ...(entityName === "activity"
      ? { activities_id: entityId }
      : entityName === "ticket"
        ? { ticket_id: entityId }
        : entityName === "task"
          ? { task_id: entityId }
          : {}),
  });

  return {
    document_id: document.id,
    file_key: document.file_path,
    file_name: document.file_name,
    mime_type: document.file_type || file.type || null,
    duration_seconds: durationSeconds ?? null,
  };
};
