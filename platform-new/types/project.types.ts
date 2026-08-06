import { ProjectPriority } from "../enums";
import type { Stage } from "./stage.types";

export type ProjectPriorityValue =
  (typeof ProjectPriority)[keyof typeof ProjectPriority];

export interface ProjectAssignedUser {
  id: string;
  full_name?: string;
  designation?: string;
  avatar_url?: string;
}

export interface ProjectContact {
  id: string;
  name?: string;
  designation?: string;
  emails?: string[];
  phone_numbers?: string[];
}

export interface ProjectTimelineStageReportMetadata {
  expected_start_date?: string | null;
  expected_end_date?: string | null;
  source_type?: "project" | "activity" | "import" | "stage_plan";
  source_activity_id?: string | null;
  source_activity_name?: string | null;
  source_activity_created_at?: string | null;
  source_notes?: string | null;
}

export interface ProjectTimelineReopenEvent {
  reason: string;
  reopened_by?: string | null;
  reopened_at: string;
}

export interface ProjectTimelineMetadata {
  stage_report?: ProjectTimelineStageReportMetadata;
  reopen_history?: ProjectTimelineReopenEvent[];
  [key: string]: unknown;
}

export interface ProjectTimelineEntry {
  stage_id: string;
  stage_name: string;
  expected_start_date?: string | null;
  expected_end_date?: string | null;
  actual_start_date?: string | null;
  actual_end_date?: string | null;
  changed_by?: string;
  changed_at: string;
  source_type?: "project" | "activity";
  source_activity_id?: string | null;
  source_activity_name?: string | null;
  source_activity_created_at?: string | null;
  source_notes?: string | null;
  is_reopened?: boolean;
  reopen_reason?: string | null;
  metadata?: ProjectTimelineMetadata;
}

export interface ProjectTimeline {
  timeline: ProjectTimelineEntry[];
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  state?: string;
  city?: string;
  ac_capacity?: string;
  dc_capacity?: string;
  epc?: string;
  is_active: boolean;
  commissioning_date?: Date;
  commissioning_invoice_email_sent?: boolean;
  files: string[];
  certificate: string[];
  timeline?: ProjectTimeline;
  priority: ProjectPriorityValue;
  created_at: Date;
  updated_at?: Date;
  stage_id: string;
  stage_name?: string;
  stage_ids?: any;
  company_id: string;
  company_name?: string;
  company_logo?: string;
  created_by: string;
  created_by_name?: string;
  created_by_avatar_url?: string;
  updated_by?: string;
  updated_by_name?: string;
  project_type_id?: string | null;
  project_subtype_id?: string | null;
  project_type_name?: string | null;
  project_subtype_name?: string | null;
  assigned_to: ProjectAssignedUser[];
  contacts: ProjectContact[];
}

export interface ProjectBoardProject {
  id: string;
  name: string;
  state?: string;
  city?: string;
  ac_capacity?: string;
  dc_capacity?: string;
  epc?: string;
  priority: ProjectPriorityValue;
  commissioning_date?: Date;
  company_name?: string;
  assigned_to: Array<Pick<ProjectAssignedUser, "full_name" | "avatar_url">>;
  created_by_name?: string;
}

export interface CreateProjectInput {
  name: string;
  description?: string;
  state?: string;
  city?: string;
  ac_capacity?: string;
  dc_capacity?: string;
  epc?: string;
  company_id: string;
  contacts_id?: string[];
  is_active?: boolean;
  assigned_to?: string[];
  files?: string[];
  certificate?: string[];
  project_type_id?: string | null;
  project_subtype_id?: string | null;
  priority?: ProjectPriorityValue;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  state?: string;
  city?: string;
  ac_capacity?: string;
  dc_capacity?: string;
  epc?: string;
  company_id?: string;
  contacts_id?: string[];
  assigned_to?: string[];
  files?: string[];
  certificate?: string[];
  project_type_id?: string | null;
  project_subtype_id?: string | null;
  priority?: ProjectPriorityValue;
}

export interface ChangeProjectStageInput {
  stage_id: string;
  expected_start_date: string;
  expected_end_date: string;
  source_context?: {
    source_type?: "project" | "activity";
    activity_id?: string | null;
    activity_name?: string | null;
    activity_created_at?: string | null;
    notes?: string | null;
  };
}

export interface ProjectStagePlan {
  stage_id: string;
  expected_start_date: string;
  expected_end_date: string;
}

export interface UpdateProjectStagePlansInput {
  stages: ProjectStagePlan[];
}

export interface ProjectBoardStage extends Stage {
  projects: ProjectBoardProject[];
}

export interface ProjectProgress {
  completed_stages: number;
  total_stages: number;
  remaining_stages: number;
  percentage: number;
  current_stage_id?: string;
  current_stage_name?: string;
}

export interface ProjectTimelineStageState {
  stage_id: string;
  stage_name: string;
  order_number: number;
  status: "completed" | "current" | "future";
  editable: boolean;
  expected_start_date?: string | null;
  expected_end_date?: string | null;
  actual_start_date?: string | null;
  actual_end_date?: string | null;
  changed_by?: string;
  changed_at?: string | null;
  is_reopened?: boolean;
  reopen_reason?: string | null;
  metadata?: ProjectTimelineMetadata;
}

export interface ProjectTimelineState {
  project_id: string;
  current_stage_id?: string;
  current_stage_name?: string;
  stages: ProjectTimelineStageState[];
}

export interface ProjectFilters {
  stage_id?: string;
  priority?: ProjectPriorityValue;
  assigned_to?: string;
  company_id?: string;
  state?: string;
  city?: string;
  ac_capacity?: string;
  dc_capacity?: string;
  epc?: string;
  created_by?: string;
  updated_by?: string;
  search?: string;
  project_name_search?: string;
  created_period?: "this_week" | "this_month";
  created_at_from?: string;
  created_at_to?: string;
  updated_at_from?: string;
  updated_at_to?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  visibility_user_id?: string;
  visibility_scope?: "assigned" | "own" | "assigned_or_own";
}

export interface AssignUsersInput {
  user_ids: string[];
}
