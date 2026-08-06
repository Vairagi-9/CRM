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
  order_number: number;
  is_active: boolean;
  default_activities?: StageDefaultActivityTemplate[];
}

export interface CreateStageInput {
  name: string;
  order_number?: number;
}

export interface UpdateStageInput {
  name?: string;
  order_number?: number;
}

export interface CreateStageDefaultActivityInput {
  name: string;
  description?: string;
  priority?: "low" | "medium" | "high";
  expected_time?: number | null;
}

export interface UpdateStageDefaultActivityInput {
  name?: string;
  description?: string;
  priority?: "low" | "medium" | "high";
  expected_time?: number | null;
}

export interface ReorderStagesInput {
  stage_ids: string[];
}
