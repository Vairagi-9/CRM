/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import appToast from "@/components/common/toast";
import { api, getErrorMessage } from "@/services/api";
import { projectEndpoints, testingDeviceEndpoints } from "@/services/endpoints";
import type { Option } from "@/components/common/AsyncSelect";

export type TestingDeviceStatus = string;

export type RawTestingDevice = {
  id: string;
  project_id: string | null;
  project_name: string | null;
  epc: string | null;
  type: string | null;
  device: string | null;
  rs_no: string | null;
  serial_number: string | null;
  imei_number: string | null;
  mac_no: string | null;
  router_no: string | null;
  sim_number: string | null;
  tested_by: string | null;
  tested_by_name?: string | null;
  status: TestingDeviceStatus | null;
  status_history?: any;
  created_by: string | null;
  created_by_name?: string | null;
  updated_by: string | null;
  updated_by_name?: string | null;
  created_at: string;
  updated_at: string | null;
};

export type TestingDeviceListResponse = {
  success?: boolean;
  data?: RawTestingDevice[];
  message?: string;
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages?: number;
      hasNext?: boolean;
      hasPrev?: boolean;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    };
  };
};

export type TestingDeviceByIdResponse = {
  success?: boolean;
  data?: RawTestingDevice | null;
  message?: string;
};

export type ListTestingDevicesParams = {
  page?: number;
  limit?: number;
  search?: string;
  project_id?: string;
  project_name?: string;
  epc?: string;
  type?: string;
  device?: string;
  serial_number?: string;
  status?: string;
  tested_by?: string;
  created_from?: string;
  created_to?: string;
  updated_from?: string;
  updated_to?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

export type CreateTestingDeviceInput = Partial<Omit<RawTestingDevice, "id" | "created_at" | "updated_at" | "created_by" | "updated_by">> & {
  project_id: string;
  type: string | null;
};

export type UpdateTestingDeviceInput = Partial<Omit<RawTestingDevice, "id" | "created_at" | "updated_at" | "created_by" | "project_name" | "epc">>;

export const useGetTestingDevicesQuery = (params: ListTestingDevicesParams, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ["testing-devices", params],
    queryFn: async () => {
      const { data } = await api.get<TestingDeviceListResponse>(
        testingDeviceEndpoints.LIST,
        { params },
      );
      return data;
    },
    enabled: options?.enabled ?? true,
  });
};

export const useGetTestingDeviceByIdQuery = (id?: string) => {
  return useQuery({
    queryKey: ["testing-device", id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<TestingDeviceByIdResponse>(
        testingDeviceEndpoints.GET_BY_ID(id as string),
      );
      return data;
    },
  });
};

export const useCreateTestingDeviceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateTestingDeviceInput) => {
      const { data } = await api.post(testingDeviceEndpoints.CREATE, payload);
      return data as { success?: boolean; data?: RawTestingDevice; message?: string };
    },
    onSuccess: (data) => {
      appToast.success(data?.message || "Testing device created successfully");
      queryClient.invalidateQueries({ queryKey: ["testing-devices"] });
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useUpdateTestingDeviceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateTestingDeviceInput }) => {
      const { data } = await api.put(testingDeviceEndpoints.UPDATE(id), payload);
      return data as { success?: boolean; data?: RawTestingDevice; message?: string };
    },
    onSuccess: (data, variables) => {
      appToast.success(data?.message || "Testing device updated successfully");
      queryClient.invalidateQueries({ queryKey: ["testing-devices"] });
      queryClient.invalidateQueries({ queryKey: ["testing-device", variables.id] });
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useBulkDeleteTestingDevicesMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (testingDeviceIds: string[]) => {
      const { data } = await api.delete(testingDeviceEndpoints.BULK_DELETE, {
        data: { testingDeviceIds },
      });
      return data as { success?: boolean; message?: string };
    },
    onSuccess: (data) => {
      appToast.success(data?.message || "Testing devices deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["testing-devices"] });
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const useDeleteTestingDeviceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete(testingDeviceEndpoints.BULK_DELETE, {
        data: { testingDeviceIds: [id] },
      });
      return data as { success?: boolean; message?: string };
    },
    onSuccess: (data, id) => {
      appToast.success(data?.message || "Testing device deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["testing-devices"] });
      queryClient.invalidateQueries({ queryKey: ["testing-device", id] });
    },
    onError: (error: unknown) => appToast.error(getErrorMessage(error)),
  });
};

export const TESTING_DEVICE_STATUSES = [
  "in_production",
  "panel_ready",
  "testing_in_progress",
  "testing_completed",
] as const;

type ProjectListItem = { id: string; name?: string | null; epc?: string | null };

export const loadUserOptions = async (search = ""): Promise<Option[]> => {
  const { data } = await api.get("/users", {
    params: { page: 1, limit: 25, search: search.trim() || undefined },
  });
  const users: { id: string; firstName?: string | null; lastName?: string | null; fullName?: string | null }[] =
    Array.isArray(data?.data) ? data.data : [];
  return users.map((u) => ({
    value: u.id,
    label: u.fullName || [u.firstName, u.lastName].filter(Boolean).join(" ") || u.id,
  }));
};

export const loadProjectOptions = async (search = ""): Promise<Option[]> => {
  const { data } = await api.get(projectEndpoints.GET_PROJECT_OPTIONS, {
    params: {
      page: 1,
      limit: 25,
      search: search.trim() ? search.trim() : undefined,
      sortBy: "name",
      sortOrder: "asc",
    },
  });

  const projects: ProjectListItem[] = Array.isArray(data?.data) ? data.data : [];

  return projects.map((p) => {
    const name = (p.name ?? "").trim() || "Unnamed Project";
    return {
      value: p.id,
      label: name,
    };
  });
};

export const getProjectById = async (id: string): Promise<{ id: string; name?: string | null; epc?: string | null } | null> => {
  if (!id) return null;
  const { data } = await api.get(projectEndpoints.GET_PROJECT_BY_ID(id));
  const project = data?.data ?? null;
  if (!project || typeof project !== "object") return null;
  return {
    id: String((project as any).id ?? id),
    name: (project as any).name ?? null,
    epc: (project as any).epc ?? null,
  };
};
