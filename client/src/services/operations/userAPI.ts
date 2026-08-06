import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, getErrorMessage } from "../api";
import { userEndpoints, authEndpoints } from "../endpoints";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setAuth } from "@/store/authSlice";
import type {
  User,
  UserAddress,
  UserSession,
  Pagination,
  GetUsersResponse,
  CreateUserPayload,
  UpdateUserPayload,
  UserResponse,
} from "@/types/user";

export type {
  User,
  UserAddress,
  UserSession,
  Pagination,
  GetUsersResponse,
  CreateUserPayload,
  UpdateUserPayload,
  UserResponse,
};

const USER_QUERY_KEY = ["users"] as const;

// ── Read ─────────────────────────────────────────────────────────────────────

export const useGetUsersQuery = (params?: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  roleId?: string;
  roleName?: string;
  department?: string;
  status?: string;
  isActive?: string | boolean;
  getAllUser?: boolean;
  createdFrom?: string;
  createdTo?: string;
  updatedFrom?: string;
  updatedTo?: string;
  updatedBy?: string;
}, options?: {
  enabled?: boolean;
  staleTime?: number;
  refetchOnMount?: boolean;
  refetchOnWindowFocus?: boolean;
}) => {
  return useQuery({
    queryKey: [...USER_QUERY_KEY, params ?? {}],
    queryFn: async () => {
      const { data } = await api.get<GetUsersResponse>(
        userEndpoints.GET_USER_LIST,
        { params }
      );
      return data;
    },
    enabled: options?.enabled,
    staleTime: options?.staleTime ?? 30 * 1000,
    refetchOnMount: options?.refetchOnMount,
    refetchOnWindowFocus: options?.refetchOnWindowFocus,
    placeholderData: (prev) => prev,
    retry: (failureCount, error: { response?: { status?: number } }) => {
      if (error?.response?.status === 403) return false;
      return failureCount < 2;
    },
  });
};

export const useGetUserByIdQuery = (id?: string | null) => {
  return useQuery({
    queryKey: [...USER_QUERY_KEY, "detail", id ?? ""],
    queryFn: async () => {
      if (!id) return null;
      const { data } = await api.get<UserResponse>(userEndpoints.GET_USER_BY_ID(id));
      return data;
    },
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
};

// ── Create ───────────────────────────────────────────────────────────────────

export const useCreateUserMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateUserPayload) => {
      const { data } = await api.post<UserResponse>(
        userEndpoints.CREATE_USER,
        payload
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
      const msg = data.message || "User created successfully";
      toast.success(msg, { duration: 5000 });
    },
    onError: (error: unknown) => {
      const axiosError = error as {
        response?: {
          status?: number;
          data?: {
            message?: string;
            errors?: { field: string; message: string }[];
          };
        };
      };
      const serverErrors = axiosError.response?.data?.errors;
      const serverMsg    = axiosError.response?.data?.message;
      if (serverErrors?.length) {
        serverErrors.forEach((e) => toast.error(`${e.field}: ${e.message}`));
      } else {
        toast.error(serverMsg || getErrorMessage(error) || "Failed to create user");
      }
    },
  });
};

// ── Update ───────────────────────────────────────────────────────────────────

export const useUpdateUserMutation = () => {
  const queryClient = useQueryClient();
  const dispatch    = useAppDispatch();
  const currentUser = useAppSelector((s) => s.auth.user);

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateUserPayload }) => {
      const { data } = await api.put<UserResponse>(
        userEndpoints.UPDATE_USER(id),
        payload
      );
      return data;
    },
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: ["my-profile"] });
      const previous = queryClient.getQueryData<User>(["my-profile"]);
      if (currentUser && id === currentUser.id) {
        queryClient.setQueryData<User>(["my-profile"], (old) => {
          if (!old) return old;
          return {
            ...old,
            ...payload,
            permissions: old.permissions,
            address: payload.address ? { ...old.address, ...payload.address } : old.address,
            phoneNumbers: Object.prototype.hasOwnProperty.call(payload, "phoneNumbers")
              ? payload.phoneNumbers ?? null
              : old.phoneNumbers,
          };
        });
      }
      return { previous };
    },
    onSuccess: (data, { id }) => {
      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...USER_QUERY_KEY, "detail", id] });
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "profile"] });
      // If the updated user is the current session user, sync Redux from the
      // backend response instead of the submitted payload so permissions stay exact.
      if (currentUser && id === currentUser.id && data.data) {
        const updatedUser = data.data;
        dispatch(setAuth({
          user: {
            id: updatedUser.id,
            firstName: updatedUser.firstName ?? "",
            lastName: updatedUser.lastName ?? "",
            fullName:
              updatedUser.fullName ||
              [updatedUser.firstName, updatedUser.lastName].filter(Boolean).join(" ") ||
              updatedUser.email,
            email: updatedUser.email,
            role: updatedUser.roleName ?? "",
            permissions: updatedUser.permissions ?? [],
            department: updatedUser.department ?? ""
          },
          permissions: updatedUser.permissions ?? [],
        }));
      }
      toast.success(data.message || "User updated successfully");
    },
    onError: (error: unknown, _vars, context: { previous?: User } | undefined) => {
      if (context?.previous) queryClient.setQueryData(["my-profile"], context.previous);
      toast.error(getErrorMessage(error) || "Failed to update user");
    },
  });
};

// ── Delete (single) ───────────────────────────────────────────────────────────

export const useDeleteUserMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ success: boolean; message: string }>(
        userEndpoints.DELETE_USER(id)
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
      toast.success(data.message || "User deleted successfully");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error) || "Failed to delete user");
    },
  });
};

// ── Toggle Status ───────────────────────────────────────────────────────────────

export const useToggleUserStatusMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { data } = await api.put<UserResponse>(
        userEndpoints.TOGGLE_USER_STATUS(id),
        { isActive }
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
      toast.success(data.message || "User status updated");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error) || "Failed to update status");
    },
  });
};

export const useToggleUserEmailSentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, emailSent }: { id: string; emailSent: boolean }) => {
      const { data } = await api.put<UserResponse>(
        userEndpoints.TOGGLE_USER_EMAIL_SENT(id),
        { emailSent }
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "profile"] });
      toast.success(data.message || "Daily email preference updated");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error) || "Failed to update daily email preference");
    },
  });
};

// ── My Profile ───────────────────────────────────────────────────────────────

export const useGetMyProfileQuery = () => {
  return useQuery({
    queryKey: ["my-profile"],
    queryFn: async () => {
      const { data } = await api.get<UserResponse>(authEndpoints.GET_MY_PROFILE);
      return data.data;
    },
    staleTime: 60 * 1000,
  });
};

export const useUpdateMyProfileMutation = () => {
  const queryClient = useQueryClient();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((s) => s.auth.user);

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateUserPayload }) => {
      const { data } = await api.put<UserResponse>(authEndpoints.UPDATE_MY_PROFILE(id), payload);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      if (currentUser && data.data) {
        const u = data.data;
        dispatch(setAuth({
          user: {
            ...currentUser,
            firstName: u.firstName ?? currentUser.firstName,
            lastName: u.lastName ?? currentUser.lastName,
            fullName: u.fullName || currentUser.fullName,
            avatarUrl: u.avatarUrl ?? currentUser.avatarUrl,
            department: u.department ?? currentUser.department,
          },
        }));
      }
      toast.success(data.message || "Profile updated successfully");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error) || "Failed to update profile");
    },
  });
};

// ── Bulk Delete ───────────────────────────────────────────────────────────────

export const useBulkDeleteUsersMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const { data } = await api.post<{ success: boolean; message: string }>(
        userEndpoints.BULK_DELETE_USERS,
        { ids }
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
      toast.success(data.message || "Users deleted successfully");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error) || "Failed to delete users");
    },
  });
};
