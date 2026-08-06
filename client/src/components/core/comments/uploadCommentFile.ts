import { uploadDocumentFile } from "@/services/operations/documentAPI";

interface UploadCommentFileParams {
  entityId: string;
  entityName: "activity" | "ticket" | "announcement" | "follow_up" | "task";
  file: File;
}

export const uploadCommentFile = async ({
  entityId,
  entityName,
  file,
}: UploadCommentFileParams): Promise<string> => {
  const document = await uploadDocumentFile({
    file,
    usage: "comment_file",
    ...(entityName === "activity"
      ? { activities_id: entityId }
      : entityName === "ticket"
        ? { ticket_id: entityId }
        : entityName === "task"
          ? { task_id: entityId }
          : {}),
  });

  return document.file_path;
};
