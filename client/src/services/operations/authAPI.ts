import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../api";
import { authEndpoints } from "../endpoints";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuth, setAuth } from "@/store/authSlice";
import type { User } from "@/store/authSlice";
import { useEffect } from "react";
// --- Types ---

export interface SendOtpResponse {
  success: boolean;
  message?: string;
}

export interface ApiSession {
  os: string;
  device: string;
  browser: string;
  version: string;
  created_at: string;
  expires_at: string;
  ip_address: string;
  session_id: string;
  user_agent: string;
  device_type: "mobile" | "tablet" | "web" | "desktop";
}

/** API user shape (success response) */
export interface ApiUser {
  id: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email: string;
  phone?: string | null;
  dob?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  role: string;
  roleName?: string;
  permissions?: string[];
  avatar_url?: string | null;
  avatarUrl?: string | null;
  is_active?: boolean;
  isActive?: boolean;
  created_at?: string;
  updated_at?: string;
  sessions?: ApiSession[];
  epc_id?: string | null;
  plant_ids?: string[];
  department?: string;
}

/** Wrapped success response: { success, code, data: { data: user, token, permissions, message } } */
export interface VerifyOtpSuccessWrapped {
  success: true;
  code: number;
  data: {
    user: ApiUser;
    token: string;
    permissions: string[];
    message: string;
  };
}

/** Max sessions response: { data: { sessions, token }, message } */
export interface VerifyOtpMaxSessionsResponse {
  data: {
    sessions: ApiSession[];
    token: string;
  };
  message: string;
}

/** Wrapped get-all-sessions success response */
export interface GetAllSessionsWrapped {
  success: true;
  code: number;
  data: {
    data: {
      sessions: ApiSession[];
    };
    message: string;
  };
}

/** Get my profile response */
export interface GetMyProfileResponse {
  success: boolean;
  data: {
    id: string;
    firstName: string;
    lastName: string;
    fullName: string;
    email: string;
    designation?: string | null;
    phoneNumbers?: string | null;
    address?: string | null;
    roleId: string;
    roleName: string;
    isActive: boolean;
    permissions: string[];
    avatarUrl?: string | null;
    department: string;
    createdAt?: string;
    updatedAt?: string;
  };
}

export type VerifyOtpRawResponse =
  | VerifyOtpSuccessWrapped
  | VerifyOtpMaxSessionsResponse;

export function isMaxSessionsResponse(
  res: VerifyOtpRawResponse
): res is VerifyOtpMaxSessionsResponse {
  const d = (res as VerifyOtpMaxSessionsResponse).data;
  return Boolean(d && Array.isArray(d.sessions) && typeof d.token === "string");
}


export interface LoginResponse {
  success: boolean;
  data: {
    user: ApiUser;
    expiresIn: number;
  };
  message: string;
  meta?: {
    requestId: string;
  };
}

function mapApiUserToUser(api: ApiUser): User {
  const normalizedRole = String(api.role ?? api.roleName ?? "").trim().toLowerCase();
  const firstName = api.firstName ?? api.first_name ?? "";
  const lastName = api.lastName ?? api.last_name ?? "";
  const fullName =
    api.fullName ?? api.full_name ??
    [firstName, lastName].filter(Boolean).join(" ") ??
    api.email;

  return {
    id: api.id,
    fullName,
    displayName: fullName,
    firstName,
    lastName,
    avatarUrl: api.avatarUrl ?? api.avatar_url ?? null,
    email: api.email,
    role: normalizedRole,
    permissions: api.permissions ?? [],
    department: api.department ?? "",
  };
}

/** Wrapped end-sessions success response (same shape as verify-otp success) */
export type EndSessionsSuccessWrapped = VerifyOtpSuccessWrapped;

// --- Mutations ---

export const useSendOtpMutation = () => {
  return useMutation({
    mutationFn: async (email: string) => {
      const { data } = await api.post<SendOtpResponse>(
        authEndpoints.SEND_OTP,
        { email }
      );
      return data;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success("OTP sent to your email");
      } else {
        toast.error(data.message ?? "Failed to send OTP");
      }
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error) || "Failed to send OTP");
    },
  });
};

export const useGetAllSessionsQuery = (expireSessionToken: string) => {
  const token = expireSessionToken ? decodeURIComponent(expireSessionToken) : "";
  const tokenForPath = token ? encodeURIComponent(token) : "";

  return useQuery({
    queryKey: ["auth", "sessions", tokenForPath],
    enabled: Boolean(tokenForPath),
    queryFn: async () => {
      const { data } = await api.get<GetAllSessionsWrapped>(
        authEndpoints.GET_ALL_SESSIONS(tokenForPath),
        {
          params: { is_mobile: false },
          withCredentials: true,
        }
      );
      return data;
    },
    staleTime: 0,
  });
};

export const useGetMyProfileQuery = () => {
  const token = useAppSelector((state) => state.auth.token);
  const profileCacheKey = token ?? "anonymous";

  return useQuery({
    queryKey: ["auth", "profile", profileCacheKey],
    queryFn: async () => {
      const { data } = await api.get<GetMyProfileResponse>(
        authEndpoints.GET_MY_PROFILE
      );
      return data;
    },
    enabled: !!token,
    staleTime: 3 * 60_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    refetchInterval: token ? 2 * 60_000 : false,
    retry: 1,
  });
};

export const useVerifyOtpMutation = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ email, otp }: { email: string; otp: string }) => {
      const { data } = await api.post<VerifyOtpRawResponse>(
        authEndpoints.VERIFY_OTP,
        { email, otp },
        { withCredentials: true }
      );
      return data;
    },
    onSuccess: (data, variables) => {
      // Max sessions: { data: { sessions, token }, message }
      if (isMaxSessionsResponse(data)) {
        toast("Maximum login limit reached. Please manage your sessions.");
        const token = encodeURIComponent(data.data.token);
        navigate(`/auth/sessions?token=${token}`, {
          state: {
            sessions: data.data.sessions,
            email: variables.email,
          },
        });
        return;
      }
      // Success: { success, code, data: { data: user, token, permissions, message } }
      const wrapped = data as VerifyOtpSuccessWrapped;
      console.log("wrapped", wrapped);
      const payload = wrapped.data;
      if (!payload?.token || !payload?.user) {
        toast.error("Invalid login response.");
        return;
      }
      const user = mapApiUserToUser(payload.user);
      queryClient.removeQueries({ queryKey: ["auth", "profile"] });
      queryClient.removeQueries({ queryKey: ["tasks"] });
      dispatch(setAuth({ user, permissions: payload.permissions ?? [] }));
      toast.success(payload.message ?? "Login successful");
      const redirectTo = user.role === "client" ? "/tickets" : "/dashboard";
      navigate(redirectTo, { replace: true });
    },
    onError: (error: unknown, variables) => {
      // Backend can send "max sessions" as HTTP 429, which Axios treats as error.
      const maybeAxios = error as {
        response?: { status?: number; data?: unknown };
      };

      const status = maybeAxios.response?.status;
      const body = maybeAxios.response?.data;

      // Expected shape:
      // { data: { sessions: ApiSession[], token: string }, message: string }
      if (status === 429 && body && typeof body === "object") {
        const b = body as Partial<VerifyOtpMaxSessionsResponse>;
        const sessions = (b.data as { sessions?: unknown } | undefined)?.sessions;
        const tokenRaw = (b.data as { token?: unknown } | undefined)?.token;

        if (Array.isArray(sessions) && typeof tokenRaw === "string") {
          toast(b.message ?? "Too many active sessions. Log out elsewhere to continue.");
          const token = encodeURIComponent(tokenRaw);
          navigate(`/auth/sessions?token=${token}`, {
            state: {
              sessions: sessions as ApiSession[],
              email: variables.email,
            },
          });
          return;
        }
      }

      toast.error(getErrorMessage(error) || "Invalid OTP");
    },
  });
};

export const useLogoutMutation = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ success: boolean }>(
        authEndpoints.LOGOUT,
        {},
        { withCredentials: true }
      );
      return data;
    },
    onSettled: () => {
      queryClient.removeQueries({ queryKey: ["auth", "profile"] });
      queryClient.removeQueries({ queryKey: ["tasks"] });
      dispatch(clearAuth());
      navigate("/login", { replace: true });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error) || "Logout failed");
    },
  });
};

export const useLogoutSessionMutation = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      temporaryToken,
      sessionIds,
      clearAllSessions,
    }: {
      temporaryToken: string;
      sessionIds: string[];
      clearAllSessions: boolean;
    }) => {
      const { data } = await api.put<EndSessionsSuccessWrapped>(
        authEndpoints.EXPIRE_SESSIONS(temporaryToken),
        {
          clear_all_sessions: clearAllSessions,
          session_ids: sessionIds,
        },
        {
          withCredentials: true,
        }
      );
      return data;
    },
    onSuccess: (data) => {
      const payload = data.data;
      if (!payload?.token || !payload?.user) {
        toast.success("Session updated");
        return;
      }
      const user = mapApiUserToUser(payload.user);
      queryClient.removeQueries({ queryKey: ["auth", "profile"] });
      queryClient.removeQueries({ queryKey: ["tasks"] });
      dispatch(setAuth({ user, permissions: payload.permissions ?? [] }));
      toast.success(payload.message ?? "Session updated");
      navigate("/dashboard", { replace: true });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error) || "Failed to logout session");
    },
  });
};

export const useExpireAllSessionsMutation = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      temporaryToken
    }: {
      temporaryToken: string;
    }) => {
      const { data } = await api.put<EndSessionsSuccessWrapped>(
        authEndpoints.EXPIRE_SESSIONS(temporaryToken),
        {
          clear_all_sessions: true
        },
        {
          withCredentials: true,
        }
      );
      return data;
    },
    onSuccess: (data) => {
      const payload = data.data;
      if (!payload?.token || !payload?.user) {
        toast.success("All sessions expired.");
        navigate("/", { replace: true });
        return;
      }
      const user = mapApiUserToUser(payload.user);
      queryClient.removeQueries({ queryKey: ["auth", "profile"] });
      queryClient.removeQueries({ queryKey: ["tasks"] });
      dispatch(setAuth({ user, permissions: payload.permissions ?? [] }));
      toast.success(payload.message ?? "Sessions updated");
      navigate("/dashboard", { replace: true });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error) || "Failed to expire all sessions");
    },
  });
};



export const useLoginMutation = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      email: string;
      password: string;
    }) => {

      const { data } = await api.post<LoginResponse>(
        authEndpoints.LOGIN,
        payload,
        { withCredentials: true }
      );

      return data;
    },

    onSuccess: (res) => {
      if (!res.success || !res.data?.user) {
        toast.error("Invalid login response");
        return;
      }

      const user = mapApiUserToUser(res.data.user);
      queryClient.removeQueries({ queryKey: ["auth", "profile"] });
      queryClient.removeQueries({ queryKey: ["tasks"] });
      dispatch(setAuth({ user, permissions: res.data.user.permissions ?? [] }));

      toast.success(res.message || "Login successful");
      const redirectTo = user.role === "client" ? "/tickets" : "/dashboard";
      navigate(redirectTo, { replace: true });
    },

    onError: (error) => {
      toast.error(getErrorMessage(error) || "Login failed");
    },
  });
};

export const useForgotPasswordMutation = () => {
  return useMutation({
    mutationFn: async (email: string) => {
      const { data } = await api.post(
        authEndpoints.FORGOT_PASSWORD,
        { email }
      );
      return data;
    },
  });
};

export const useResendVerificationMutation = () => {
  return useMutation({
    mutationFn: async (email: string) => {
      const { data } = await api.post(authEndpoints.RESEND_VERIFICATION, { email });
      return data;
    },
    onSuccess: () => {
      toast.success("Verification mail sent successfully");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error) || "Failed to resend verification mail");
    },
  });
};

export const useResetPasswordQuery = (token: string) => {
  return useQuery({
    queryKey: ["auth", "reset-password", token],

    queryFn: async () => {
      const { data } = await api.get(
        authEndpoints.RESET_PASSWORD(token)
      );

      return data;
    },

    enabled: !!token,
  });
};

export const useResetPasswordMutation = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async ({
      token,
      newPassword,
      confirmPassword,
    }: {
      token: string;
      newPassword: string;
      confirmPassword: string;
    }) => {
      const { data } = await api.post(
        authEndpoints.RESET_PASSWORD(token),
        {
          newPassword,
          confirmPassword,
        }
      );
      return data;
    },
    onSuccess: () => {
      toast.success("Password reset successful. Please sign in with the new password.");
      navigate("/", { replace: true });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error) || "Failed to reset password");
    },
  });
};

export const useSetNewPasswordMutation = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async ({
      currentPassword,
      newPassword,
      confirmPassword,
    }: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }) => {
      const { data } = await api.post(authEndpoints.SET_NEW_PASSWORD, {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Password updated successfully.");
      navigate("/profile", { replace: true });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error) || "Failed to update password");
    },
  });
};

export const useVerifyEmailQuery = (token: string) => {

  const query = useQuery({
    queryKey: ["auth", "verify-email", token],

    queryFn: async () => {
      const { data } = await api.get(`/auth/verify-email/${token}`)
      return data
    },

    enabled: !!token
  })

  useEffect(() => {
    if (query.isSuccess) {
      toast.success("Email verified successfully")
    }

    if (query.isError) {
      toast.error("Invalid verification link")
    }

  }, [query.isSuccess, query.isError])

  return query
}

export const useSetPasswordMutation = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async ({
      token,
      newPassword,
      confirmPassword,
    }: {
      token: string;
      newPassword: string;
      confirmPassword: string;
    }) => {
      const { data } = await api.post("/auth/set-password", {
        token,
        newPassword,
        confirmPassword,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Password set successfully. You can now log in.");
      navigate("/login", { replace: true });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error) || "Failed to set password");
    },
  });
};
export const useRefreshTokenMutation = () => {
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post(
        authEndpoints.REFRESH_TOKEN(""),
        {},
        { withCredentials: true }
      );
      return data;
    },
    onError: () => {
      // refresh failed — cookies already cleared by backend
    },
  });
};
