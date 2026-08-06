export type Theme = "light" | "dark" | "system";

export interface Device {
  deviceId: string;
  deviceName: string;
  browser: string;
  os: string;
  location: string;
  ip: string;
  loginDateTime: string;
  expirationDateTime: string;
  isCurrent: boolean;
}

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  displayName?: string;
  avatarUrl?: string | null;
  email: string;
  role: string;
  department: string;
  permissions: string[];
}

export interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  permissions: string[] | null;
  theme: Theme;
}
