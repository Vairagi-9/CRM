import { TicketStatus, TicketPriority, Department } from '../enums/ticket.enum';

export type TicketStatusValue = typeof TicketStatus[keyof typeof TicketStatus];
export type TicketPriorityValue = typeof TicketPriority[keyof typeof TicketPriority];
export type DepartmentValue = typeof Department[keyof typeof Department];

export interface Ticket {
  id: string;
  ticket_number: string;
  title: string;
  description?: string | null;
  status: TicketStatusValue;
  priority: TicketPriorityValue;
  department: DepartmentValue;
  created_by: string;
  created_by_name?: string;
  updated_by?: string | null;
  updated_by_name?: string | null;
  updated_by_email?: string | null;
  assigned_to?: string | null;
  project_id?: string | null;
  due_date?: Date | null;
  attachments?: string[] | null;
  feedback?: {
    rating: number;
    description?: string | null;
    created_at: string;
    company_reply?: {
      message: string;
      created_at: string;
      created_by: string;
    } | null;
  } | null;
  status_history?: Array<{
    from_status: string | null;
    to_status: string;
    reason?: string | null;
    changed_by: string;
    changed_by_name?: string | null;
    changed_at: string;
    stayed_in_status_seconds?: number;
    stayed_in_status_human?: string;
  }>;
  status_metrics?: {
    status_durations_seconds: Record<string, number>;
    status_durations_human: Record<string, string>;
    on_hold_seconds: number;
    on_hold_human: string;
    current_status_age_seconds: number;
    current_status_age_human: string;
    total_resolution_seconds: number | null;
    total_resolution_human: string | null;
    active_resolution_seconds: number | null;
    active_resolution_human: string | null;
  };
  created_at: Date;
  updated_at?: Date | null;
  resolved_at?: Date | null;
  closed_at?: Date | null;

  // optional joined fields (like assignee_name, project_name)
  assignee_email?: string;
  assignee_name?: string;
  project_name?: string;
}

export interface CreateTicketInput {
  ticket_number?: string;            // if generated automatically, optional
  title: string;
  description?: string;
  status?: TicketStatusValue;
  priority?: TicketPriorityValue;
  department?: DepartmentValue;
  created_by: string;
  assigned_to?: string;
  project_id?: string;
  due_date?: Date;
  attachments?: string[];
  feedback?: {
    rating: number;
    description?: string | null;
    created_at: string;
    company_reply?: {
      message: string;
      created_at: string;
      created_by: string;
    } | null;
  } | null;
}

export interface UpdateTicketInput {
  title?: string;
  description?: string;
  status?: TicketStatusValue;
  priority?: TicketPriorityValue;
  department?: DepartmentValue;
  assigned_to?: string;
  project_id?: string;
  due_date?: Date;
  attachments?: string[];
  resolved_at?: Date;
  closed_at?: Date;
}

export interface TicketFilters {
  title?: string;
  status?: TicketStatusValue;
  priority?: TicketPriorityValue;
  department?: DepartmentValue;
  project_id?: string;
  project_name?: string;
  assigned_to?: string;
  created_by?: string;
  updated_by?: string;
  for_user_id?: string;          // shows tickets where user is assigned or created
  due_date?: Date;
  created_from?: Date;
  created_to?: Date;
  updated_at?: Date;
  updated_from?: Date;
  updated_to?: Date;
  due_from?: Date;
  due_to?: Date;
  has_feedback?: boolean;
  feedback_rating?: number;
  overdue?: boolean;
  unassigned?: boolean;
  start_date?: Date;
  end_date?: Date;
  search?: string;                            // search in title/description/ticket_number/project_name
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface TicketStatistics {
  total: number;
  byStatus: Record<TicketStatusValue, number>;
  byPriority: Record<TicketPriorityValue, number>;
  byDepartment: Record<DepartmentValue, number>;
  overdue: number;                          // due_date < today and status not 'resolved'/'closed'
}

export interface createTicketPayloadForRaptor {
  ticket_id:string,
  titile:string,
  description:string,
  name:string,
  email:string,
  phone_number:string,
  project_id:string,
  status:TicketStatusValue,
  priority:TicketPriorityValue,
  attachments?:string | null,
  assigned_to:string,
  created_by:string,
}
