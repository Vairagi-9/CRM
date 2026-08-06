export type CommentEntityName = 'activity' | 'ticket' | 'announcement';

export interface CommentAudio {
  document_id?: string | null;
  file_key: string;
  file_name?: string | null;
  mime_type?: string | null;
  duration_seconds?: number | null;
}

export interface CommentAuthor {
  id: string | null;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
}

export interface Comment {
  id: string;
  entity_name: CommentEntityName;
  entity_id: string;
  content: string | null;
  audio: CommentAudio | null;
  files: string[] | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: Date;
  updated_at: Date | null;
  author: CommentAuthor;
}

export interface CreateCommentInput {
  entity_name: CommentEntityName;
  entity_id: string;
  comment?: string | null;
  audio?: CommentAudio | null;
  files?: string[] | null;
}

export interface UpdateCommentInput {
  comment?: string | null;
  audio?: CommentAudio | null;
  files?: string[] | null;
}

export interface CommentFilters {
  entity_name: CommentEntityName;
  entity_id: string;
  page?: number;
  limit?: number;
  sortBy?: 'created_at' | 'updated_at';
  sortOrder?: 'asc' | 'desc';
}
