export interface CommentAudioPayload {
  document_id: string;
  file_key: string;
  file_name?: string | null;
  mime_type?: string | null;
  duration_seconds?: number | null;
}
