export interface ActivityFile {
  id?: string;
  url: string;
  name: string;
  type?: string;
  size?: number;
}

export interface Activity {
  id: string;
  name: string;
  description?: string;
  project_id?: string;
  created_by: string;
  expected_start_date?: Date;
  expected_end_date?: Date;
  current_stage_id?: string;
  files?: ActivityFile[];
  created_at: Date;
  updated_at: Date;
  updated_by?: string;
  deleted_at?: Date;
  deleted_by?: string;
  created_by_name?: string;
  created_by_avatar_url?: string;
  project_name?: string;
}

export interface CreateActivityInput {
  name: string;
  description?: string;
  expected_start_date?: Date;
  expected_end_date?: Date;
  current_stage_id?: string;
  files?: ActivityFile[];
}

export interface UpdateActivityInput {
  name?: string;
  description?: string;
  expected_start_date?: Date;
  expected_end_date?: Date;
  files?: ActivityFile[];
}

export interface UserInfo {
  id: string;
  name: string;
  email: string;
}

export interface DeleteActivityResponse {
  message: string;
  deletionInfo: {
    activityName: string;
    projectId?: string;
    projectName?: string;
    deletedBy: string;
    deletedAt: Date;
    relatedDataCleaned: string[];
  };
}

export interface ActivityFilters {
  project_id?: string;
  created_by?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreatedByMeFilters {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  project_id?: string;
  search?: string;
}


export interface ActivityStatisticsFilters {
  projectId?: string;
  dateFrom?: string;
  dateTo?: string;
  groupBy?: 'project' | 'user' | 'date';
}

export interface ActivityOverview {
  total: number;
  overdue: number;
}

export interface ActivityBreakdown {
  project: Array<{ 
    project_id: string; 
    project_name: string; 
    total_activities: number; 
  }>;
  user: Array<{ 
    user_id: string; 
    user_name: string; 
    email: string;
    total_created: number; 
  }>;
}

export interface ActivityTimeline {
  date: string;
  created: number;
}

export interface ActivityPerformanceMetrics {
  overdue_count: number;
}

export interface ActivityStatisticsResponse {
  overview: ActivityOverview;
  breakdowns: ActivityBreakdown;
  timeline: ActivityTimeline[];
  performance: ActivityPerformanceMetrics;
  filters: ActivityStatisticsFilters & { appliedFilters: string[] };
}


export interface ActivityComment {
  id: string;
  content: string | null;
  audio?: {
    document_id?: string | null;
    file_key: string;
    file_name?: string | null;
    mime_type?: string | null;
    duration_seconds?: number | null;
  } | null;
  created_at: Date;
  updated_at: Date;
  author: {
    id: string;
    name: string;
    email: string;
  };
}

export interface ActivityPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

export interface ActivityDetailResponse extends Activity {
  comments: ActivityComment[];
  permissions: ActivityPermissions;
}
