export interface AssignedUser {
  id: string;
  full_name: string;
  avatar_url: string | null;
}

export interface Project {
  id: string;
  name: string;
  priority: "low" | "medium" | "high";
  commissioning_date: string | null;
  company_name: string;
  assigned_to: AssignedUser[];
  created_by_name: string;
}

export interface StageDefaultActivityTemplate {
  id: string;
  name: string;
  description?: string;
  priority: "low" | "medium" | "high";
  expected_time?: number | null;
}

export interface Stage {
  id: string;
  name: string;
  type?: "all" | "order";
  order_number: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  default_activities?: StageDefaultActivityTemplate[];
}

export interface StageWithProjects extends Stage {
  projects: Project[];
}

export interface CreateStagePayload {
  name: string;
  order_number?: number;
}

export interface UpdateStagePayload {
  name?: string;
  order_number?: number;
  is_active?: boolean;
}

export interface CreateStageDefaultActivityPayload {
  name: string;
  description?: string;
  priority?: "low" | "medium" | "high";
  expected_time?: number | null;
}

export interface UpdateStageDefaultActivityPayload {
  name?: string;
  description?: string;
  priority?: "low" | "medium" | "high";
  expected_time?: number | null;
}

export interface ReorderStagesPayload {
  stage_ids: string[];
}

export interface StagesListResponse {
  success: boolean;
  data: Stage[];
  message?: string;
}

export interface StageResponse {
  success: boolean;
  data: Stage;
  message?: string;
}

export interface ProjectBoardResponse {
  success: boolean;
  data: StageWithProjects[];
  message?: string;
}
