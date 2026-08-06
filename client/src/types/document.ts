// ─── Document Types ───────────────────────────────────────────────────────────

export interface AppDocument {
  id: string;
  file_name: string;
  file_type?: string;
  file_size?: number;
  file_path: string;
  uploaded_by?: string;
  uploaded_at: string;
  project_id?: string;
  company_id?: string;
  order_id?: string;
  ticket_id?: string;
  activities_id?: string;
  task_id?: string;
  is_deleted: boolean;
}

export interface ListDocumentsFilters {
  page?: number;
  limit?: number;
  search?: string;
  file_path?: string;
  file_type?: string;
  file_name?: string;
  uploaded_by?: string;
  uploaded_from?: string;
  uploaded_to?: string;
  project_id?: string;
  company_id?: string;
  order_id?: string;
  ticket_id?: string;
  activities_id?: string;
  task_id?: string;
  is_deleted?: boolean;
  include_deleted?: boolean;
  include_system_files?: boolean;
  sortBy?: "uploaded_at" | "file_name" | "file_type" | "file_size";
  sortOrder?: "asc" | "desc";
}

export interface UploadDocumentInput {
  file: File;
  project_id?: string;
  company_id?: string;
  order_id?: string;
  ticket_id?: string;
  activities_id?: string;
  task_id?: string;
  usage?:
    | "default"
    | "comment_audio"
    | "comment_file"
    | "avatar"
    | "announcement_file"
    | "project_file"
    | "project_certificate"
    | "expense_receipt"
    | "expense_contact_file";
}
