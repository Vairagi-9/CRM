import { UserRole } from '../enums/role.enum';

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: ApiError[];
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    requestId?: string;
    pagination?: PaginationMeta;
    statusCounts?: Record<string, number>;
    [key: string]: unknown;
  };
}

export interface ApiError {
  field: string;
  message: string;
}

export interface UserSession {
  session_id: string;
  expires_at: string;
  ip_address?: string;
  user_agent?: string;
  created_at?: string;
}

export interface UserRow {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  department?: string | null;
  manager_id?: string | null;
  role: UserRole;
  is_active: boolean;
  permissions: string[];
  sessions: UserSession[];
 
}

export interface CurrentUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  department?: string | null;
  manager_id?: string | null;
  role: UserRole;
  permissions: string[];
  current_session_id: string;
  
}

// kept for jwt.ts compatibility
export interface UserTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  permissions: string[];
  sessionId: string;
}

export interface DbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  max?: number;
  idleTimeoutMillis?: number;
  connectionTimeoutMillis?: number;
  ssl?: boolean | { rejectUnauthorized: boolean };
}
