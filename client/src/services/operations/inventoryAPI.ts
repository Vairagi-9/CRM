import { api, getErrorMessage } from "../api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { inventoryEndpoints } from "../endpoints";
import type {
  InventoryItem,
  CreateInventoryItemInput,
  UpdateInventoryItemInput,
  DeleteInventoryItemsInput,
  GetInventoryResponse,
  InventoryItemResponse,
  InventoryHistoryItem,
  InventoryHistoryQueryParams,
  InventoryHistoryResponse,
  InventoryType,
  InventoryTypesResponse,
  CreateInventoryTypeInput,
  UpdateInventoryTypeInput,
  CreateInventoryMovementInput,
  InventoryMovement,
  InventoryMovementFilters,
  InventoryMovementsResponse,
  InventoryRepairSummary,
  InventoryRepairSummaryResponse,
} from "@/types/inventory";

export type {
  InventoryItem,
  CreateInventoryItemInput,
  UpdateInventoryItemInput,
  DeleteInventoryItemsInput,
  GetInventoryResponse,
  InventoryItemResponse,
  InventoryHistoryItem,
  InventoryHistoryQueryParams,
  InventoryHistoryResponse,
  InventoryType,
  InventoryTypesResponse,
  CreateInventoryTypeInput,
  UpdateInventoryTypeInput,
  CreateInventoryMovementInput,
  InventoryMovement,
  InventoryMovementFilters,
  InventoryMovementsResponse,
  InventoryRepairSummary,
  InventoryRepairSummaryResponse,
};

export interface InventoryListQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  name?: string;
  category?: string;
  company_name?: string;
  seller_name?: string;
  model_number?: string;
  min_stock?: number;
  max_stock?: number;
  min_price?: number;
  max_price?: number;
  created_by?: string;
  updated_by?: string;
  created_from?: string;
  created_to?: string;
  updated_from?: string;
  updated_to?: string;
  sortBy?: "created_at" | "updated_at" | "name" | "category" | "company_name" | "seller_name" | "model_number" | "stock" | "price" | "uom" | "is_serialized" | "is_active";
  sortOrder?: "asc" | "desc";
}

export interface InventoryTypeListQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  is_active?: boolean;
  sortBy?: "created_at" | "updated_at" | "type_name" | "is_active";
  sortOrder?: "asc" | "desc";
}

export interface InventoryMovementListQueryParams extends InventoryMovementFilters {}

const parsePrice = (price: number | string | undefined) => {
  if (price === undefined || price === null || price === "") {
    return undefined;
  }
  const parsed = typeof price === "string" ? Number(price) : price;
  if (!Number.isFinite(parsed)) {
    throw new Error("price must be a numeric value");
  }
  return parsed;
};
export const useGetInventoryQuery = (params: InventoryListQueryParams = {}) => {
  const normalizedParams = Object.fromEntries(
    Object.entries(params).flatMap(([key, value]) => {
      if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed ? [[key, trimmed]] : [];
      }
      if (value === undefined || value === null) {
        return [];
      }
      return [[key, value]];
    }),
  ) as InventoryListQueryParams;

  return useQuery({
    queryKey: ["inventory", normalizedParams],
    queryFn: async () => {
      const { data } = await api.get(inventoryEndpoints.GET_ALL, {
        params: normalizedParams,
      });
      return data as GetInventoryResponse;
    },
    staleTime: 5 * 60 * 1000,
    placeholderData: (prev) => prev,
    retry: (failureCount, error: { response?: { status?: number } }) => {
      if (error?.response?.status === 403) return false;
      return failureCount < 2;
    },
  });
};

export const useGetInventoryItemQuery = (id?: string) =>
  useQuery({
    queryKey: ["inventory", id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get(inventoryEndpoints.GET_BY_ID(id!));
      return data as InventoryItemResponse;
    },
  });

export const useGetInventoryTypesQuery = (
  params: InventoryTypeListQueryParams = {},
  enabled = true,
) => {
  const normalizedParams = Object.fromEntries(
    Object.entries(params).flatMap(([key, value]) => {
      if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed ? [[key, trimmed]] : [];
      }
      if (value === undefined || value === null) {
        return [];
      }
      return [[key, value]];
    }),
  ) as InventoryTypeListQueryParams;

  return useQuery({
    queryKey: ["inventory-types", normalizedParams],
    queryFn: async () => {
      const { data } = await api.get(inventoryEndpoints.GET_TYPES, {
        params: normalizedParams,
      });
      return data as InventoryTypesResponse;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    placeholderData: (prev) => prev,
  });
};

export const useGetInventoryTypeByIdQuery = (id?: string, enabled = true) =>
  useQuery({
    queryKey: ["inventory-type", id],
    queryFn: async () => {
      const { data } = await api.get(inventoryEndpoints.GET_TYPE_BY_ID(id!));
      return data as { success: boolean; data: InventoryType; message: string; meta?: { requestId?: string } };
    },
    enabled: enabled && !!id,
  });

export const useGetInventoryMovementsQuery = (
  params: InventoryMovementListQueryParams = {},
  enabled = true,
) => {
  const normalizedParams = Object.fromEntries(
    Object.entries(params).flatMap(([key, value]) => {
      if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed ? [[key, trimmed]] : [];
      }
      if (value === undefined || value === null) {
        return [];
      }
      return [[key, value]];
    }),
  ) as InventoryMovementListQueryParams;

  return useQuery({
    queryKey: ["inventory-movements", normalizedParams],
    queryFn: async () => {
      const { data } = await api.get(inventoryEndpoints.GET_MOVEMENTS, {
        params: normalizedParams,
      });
      return data as InventoryMovementsResponse;
    },
    enabled,
    placeholderData: (prev) => prev,
  });
};

export const useGetInventoryMovementByIdQuery = (id?: string, enabled = true) =>
  useQuery({
    queryKey: ["inventory-movement", id],
    queryFn: async () => {
      const { data } = await api.get(inventoryEndpoints.GET_MOVEMENT_BY_ID(id!));
      return data as { success: boolean; data: InventoryMovement; message: string; meta?: { requestId?: string } };
    },
    enabled: enabled && !!id,
  });

export const useGetInventoryRepairSummaryQuery = (enabled = true) =>
  useQuery({
    queryKey: ["inventory-repair-summary"],
    queryFn: async () => {
      const { data } = await api.get(inventoryEndpoints.GET_REPAIR_SUMMARY);
      return data as InventoryRepairSummaryResponse;
    },
    enabled,
    placeholderData: (prev) => prev,
  });

export const useGetInventoryMovementsByInventoryQuery = (
  inventoryId?: string,
  params: InventoryMovementListQueryParams = {},
  enabled = true,
) => {
  const normalizedParams = Object.fromEntries(
    Object.entries(params).flatMap(([key, value]) => {
      if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed ? [[key, trimmed]] : [];
      }
      if (value === undefined || value === null) {
        return [];
      }
      return [[key, value]];
    }),
  ) as InventoryMovementListQueryParams;

  return useQuery({
    queryKey: ["inventory-movements-by-inventory", inventoryId, normalizedParams],
    queryFn: async () => {
      const { data } = await api.get(inventoryEndpoints.GET_MOVEMENTS_BY_INVENTORY(inventoryId!), {
        params: normalizedParams,
      });
      return data as InventoryMovementsResponse;
    },
    enabled: enabled && !!inventoryId,
  });
};

export const useGetInventorySerialHistoryQuery = (
  serialNumber?: string,
  params: InventoryMovementListQueryParams = {},
  enabled = true,
) => {
  const normalizedParams = Object.fromEntries(
    Object.entries(params).flatMap(([key, value]) => {
      if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed ? [[key, trimmed]] : [];
      }
      if (value === undefined || value === null) {
        return [];
      }
      return [[key, value]];
    }),
  ) as InventoryMovementListQueryParams;

  return useQuery({
    queryKey: ["inventory-serial-history", serialNumber, normalizedParams],
    queryFn: async () => {
      const { data } = await api.get(inventoryEndpoints.GET_SERIAL_HISTORY(serialNumber!), {
        params: normalizedParams,
      });
      return data as InventoryMovementsResponse;
    },
    enabled: enabled && !!serialNumber,
  });
};

export const useGetInventoryHistoryQuery = (
  id?: string,
  params: InventoryHistoryQueryParams = {},
) => {
  const normalizedParams = Object.fromEntries(
    Object.entries(params).flatMap(([key, value]) => {
      if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed ? [[key, trimmed]] : [];
      }
      if (value === undefined || value === null) {
        return [];
      }
      return [[key, value]];
    }),
  ) as InventoryHistoryQueryParams;

  return useQuery({
    queryKey: ["inventory-history", id, normalizedParams],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get(inventoryEndpoints.GET_HISTORY(id!), {
        params: normalizedParams,
      });
      return data as InventoryHistoryResponse;
    },
  });
};

function stripEmptyImage<T extends { image?: string }>(payload: T): T {
  const clean = { ...payload };
  if (!clean.image || !clean.image.trim()) delete clean.image;
  return clean;
}

export const useCreateInventoryItemMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateInventoryItemInput) => {
      const normalizedPayload = {
        ...payload,
        price: parsePrice(payload.price),
      };
      const { data } = await api.post(inventoryEndpoints.CREATE, stripEmptyImage(normalizedPayload));
      return data;
    },
    onSuccess: () => {
      toast.success("Item created successfully");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useUpdateInventoryItemMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateInventoryItemInput }) => {
      const normalizedPayload = {
        ...data,
        price: parsePrice(data.price),
      };
      const { data: res } = await api.put(inventoryEndpoints.UPDATE(id), stripEmptyImage(normalizedPayload));
      return res;
    },
    onSuccess: () => {
      toast.success("Item updated successfully");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useDeleteInventoryItemsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: DeleteInventoryItemsInput) => {
      const { data } = await api.delete(inventoryEndpoints.DELETE, { data: payload });
      return data;
    },
    onSuccess: () => {
      toast.success("Items deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useCreateInventoryTypeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateInventoryTypeInput) => {
      const { data } = await api.post(inventoryEndpoints.GET_TYPES, payload);
      return data;
    },
    onSuccess: () => {
      toast.success("Inventory type created successfully");
      queryClient.invalidateQueries({ queryKey: ["inventory-types"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useUpdateInventoryTypeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateInventoryTypeInput }) => {
      const response = await api.put(inventoryEndpoints.UPDATE_TYPE(id), data);
      return response.data;
    },
    onSuccess: (_, { id }) => {
      toast.success("Inventory type updated successfully");
      queryClient.invalidateQueries({ queryKey: ["inventory-types"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-type", id] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useDeleteInventoryTypeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(inventoryEndpoints.DELETE_TYPE(id));
      return response.data;
    },
    onSuccess: () => {
      toast.success("Inventory type deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["inventory-types"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useCreateInventoryMovementMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateInventoryMovementInput) => {
      const { data } = await api.post(inventoryEndpoints.CREATE_MOVEMENT, payload);
      return data;
    },
    onSuccess: () => {
      toast.success("Inventory movement created successfully");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-movements"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-movements-by-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-repair-summary"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};
