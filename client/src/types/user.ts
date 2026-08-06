export interface UserAddress {
  city?: string;
  state?: string;
  street?: string;
  country?: string;
  zipCode?: string;
}

export interface UserSession {
  created_at: string;
  expires_at: string;
  ip_address: string;
  session_id: string;
  user_agent: string;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  designation: string | null;
  department: string;
  employeeId?: string | null;
  avatarUrl: string | null;
  phoneNumbers: string[] | null;
  address: UserAddress | null;
  roleId: string;
  roleName: string;
  isActive: boolean;
  emailSent: boolean;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  createdByName?: string | null;
  updatedBy: string | null;
  managerId?: string | null;
  managerName?: string | null;
  managerEmail?: string | null;
  emailSentDate?: string | null;
  sessions: UserSession[];
  updatedByName?: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface GetUsersResponse {
  success: boolean;
  data: User[];
  message: string;
  meta: {
    pagination: Pagination;
    requestId: string;
  };
}

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumbers?: string[];
  designation?: string | null;
  roleName?: string;
  department?: string;
  address?: UserAddress;
  employeeId?: string | null;
  permissions?: string[];
  isActive?: boolean;
  avatarUrl?: string | null;
  managerId?: string | null;
}

export type UpdateUserPayload = Partial<CreateUserPayload>;

export interface UserResponse {
  success: boolean;
  data: User;
  message: string;
}

// ── Register page types ───────────────────────────────────────────────────────

export interface UserTableRow {
  id: string;
  fullName: string;
  email: string;
  employeeId: string;
  designation: string;
  manager: string;
  roleName: string;
  department: string;
  phoneNumbers: string;
  location: string;
  isActive: boolean;
  emailSent: boolean;
  createdAt: string;
  createdBy: string;
  permissionsCount: number;
}

export interface ActionHandlers {
  onEdit:          (id: string) => void;
  onDelete:        (id: string) => void;
  onDeleteConfirm: (id: string) => void;
  onToggle:        (id: string, isActive: boolean) => void;
  onToggleEmailSent: (id: string, emailSent: boolean) => void;
  onResend:        (id: string, email: string) => void;
}

export interface FormState {
  open: boolean;
  editUser: User | null;
}

export interface UserFormValues {
  firstName: string;
  lastName: string;
  email: string;
  designation: string;
  roleName: string;
  department: string;
  isActive: boolean;
  phoneNumbers: { value: string }[];
  street: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  managerId: string;
  permissions: Record<string, boolean>;
}
