import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { permissionEndpoints } from "../endpoints";
import toast from "react-hot-toast";
import { formatErrorForToast } from "@/utils/errorFormatter";

// --- Types ---

export interface CreatePermissionInput {
  name: string;
  display_name: string;
  module: string;
  roles: string[];
  parent_permission_id?: string | null;
  is_system?: boolean;
  is_default?: boolean;
}

export interface Permission {
  id: string;
  name: string;
  display_name: string;
  module: string;
  roles: string[];
  parent_permission_name?: string | null;
  is_system: boolean;
  is_default: boolean;
  is_active?: boolean;
  created_by?: string;
  updated_by?: string;
  created_by_name?: string;
  updated_by_name?: string;
  created_at?: string;
  updated_at?: string;
}

export interface GetAllPermissionsResponse {
  success: boolean;
  code: number;
  data: {
    permissions: Permission[];
  };
}

export interface GetPermissionDetailsResponse {
  success: boolean;
  code: number;
  data: {
    data: Permission;
    message?: string;
  };
  message?: string;
}

export interface CreatePermissionResponse {
  success: boolean;
  code: number;
  data: {
    data: Permission;
    message: string;
  };
  message?: string;
}

export interface UpdatePermissionResponse {
  success: boolean;
  code: number;
  data: {
    data?: Permission;
    message?: string;
    modifiedProperties?: Partial<Permission>;
  };
  message?: string;
}

export interface DeletePermissionResponse {
  success: boolean;
  code: number;
  data?: unknown;
  message: string;
}

export interface UpdatePermissionInput extends Partial<CreatePermissionInput> {
  id: string;
}

/** Filter keys sent to the list API (query params). Omit empty values. */
export type PermissionListFilters = Record<string, string>;

// --- Queries ---

export const useGetPermissionListQuery = ({
  search = "",
  filters = {},
  columns,
}: {
  search?: string;
  filters?: PermissionListFilters;
  columns?: string[];
} = {}) => {
  const cleanFilters = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v != null && String(v).trim() !== "")
  );
  const filterKey = JSON.stringify(cleanFilters);
  const columnsKey = columns ? JSON.stringify(columns.sort()) : "";
  
  return useQuery({
    queryKey: ["permission", "list", search, filterKey, columnsKey],
    queryFn: async () => {
      const params: Record<string, string | string[]> = {
        ...(search ? { search } : {}),
        // ...cleanFilters,
        // ...(columns && columns.length > 0 ? { columns } : {}),
      };
      const { data } = await api.get<GetAllPermissionsResponse>(permissionEndpoints.GET_PERMISSION_LIST, {
        params,
      });
      return data;
    },
    staleTime: 30_000,
  });
};

// Query for fetching permissions with only id and display_name (for dropdowns)
export const useGetPermissionOptionsQuery = () => {
  return useQuery({
    queryKey: ["permission", "options"],
    queryFn: async () => {
      const { data } = await api.get<GetAllPermissionsResponse>(permissionEndpoints.GET_PERMISSION_LIST, {
        params: {
          columns: ["id", "display_name"],
        },
      });
      return data;
    },
    staleTime: 60_000,
  });
};

// Query to fetch all active permission names from backend (auto-syncs when new permissions are added)
export const useGetBackendPermissionsQuery = () => {
  return useQuery({
    queryKey: ["permission", "backend-names"],
    queryFn: async () => {
      const { data } = await api.get<GetAllPermissionsResponse>(permissionEndpoints.GET_PERMISSION_LIST, {
        params: { limit: 500 },
      });
      // Backend returns { grouped_permissions: Record<string, Permission[]>, total, modules }
      const grouped = (data.data as any)?.grouped_permissions as Record<string, Permission[]> | undefined;
      if (grouped) {
        return Object.values(grouped).flat().map((p) => p.name);
      }
      // Fallback: flat array shape
      return (data.data?.permissions ?? []).map((p) => p.name);
    },
    staleTime: 5 * 60_000,
  });
};

export const useGetPermissionDetailsQuery = (id: string | null | undefined) => {
  return useQuery({
    queryKey: ["permission", "details", id],
    queryFn: async () => {
      if (!id) throw new Error("Permission ID is required");
      const { data } = await api.get<GetPermissionDetailsResponse>(
        permissionEndpoints.GET_PERMISSION_BY_ID(id)
      );
      return data;
    },
    enabled: !!id,
    staleTime: 60_000,
  });
};

// --- Mutations ---

export const useCreatePermissionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreatePermissionInput) => {
      // Convert empty strings to null
      const cleanedInput = Object.fromEntries(
        Object.entries(input).map(([key, value]) => [
          key,
          value === "" ? null : value,
        ])
      ) as CreatePermissionInput;
      
      const { data } = await api.post<CreatePermissionResponse>(
        permissionEndpoints.CREATE_PERMISSION,
        cleanedInput
      );
      return data;
    },
    onSuccess: (data) => {
      toast.success(data.data?.message || data.message || "Permission created successfully");
      queryClient.invalidateQueries({ queryKey: ["permission", "list"] });
    },
    onError: (error: unknown) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      toast.error(mainMessage);
      if (parameterMessages.length > 0) {
        setTimeout(() => {
          parameterMessages.forEach((msg) => {
            toast.error(msg, { duration: 4000 });
          });
        }, 100);
      }
    },
  });
};

export const useUpdatePermissionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...input }: UpdatePermissionInput) => {
      // Convert empty strings to null
      const cleanedInput = Object.fromEntries(
        Object.entries(input).map(([key, value]) => [
          key,
          value === "" ? null : value,
        ])
      ) as Partial<CreatePermissionInput>;
      
      const { data } = await api.put<UpdatePermissionResponse>(
        permissionEndpoints.UPDATE_PERMISSION(id),
        cleanedInput
      );
      return data;
    },
    onSuccess: (data, variables) => {
      toast.success(data.message || data.data?.message || "Permission updated successfully");
      queryClient.invalidateQueries({ queryKey: ["permission", "list"] });
      queryClient.invalidateQueries({ queryKey: ["permission", "details", variables.id] });
    },
    onError: (error: unknown) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      toast.error(mainMessage);
      if (parameterMessages.length > 0) {
        setTimeout(() => {
          parameterMessages.forEach((msg) => {
            toast.error(msg, { duration: 4000 });
          });
        }, 100);
      }
    },
  });
};

export const useDeletePermissionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<DeletePermissionResponse>(
        permissionEndpoints.DELETE_PERMISSION(id)
      );
      return data;
    },
    onSuccess: (data) => {
      toast.success(data.message || "Permission deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["permission", "list"] });
    },
    onError: (error: unknown) => {
      const { mainMessage, parameterMessages } = formatErrorForToast(error);
      toast.error(mainMessage);
      if (parameterMessages.length > 0) {
        setTimeout(() => {
          parameterMessages.forEach((msg) => {
            toast.error(msg, { duration: 4000 });
          });
        }, 100);
      }
    },
  });
};
