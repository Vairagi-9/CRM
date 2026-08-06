import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, getErrorMessage } from "../../api";
import { orderEndpoints } from "../../endpoints";
 
// ── Types (mirrors backend order.types.ts exactly) ────────────────────────────

export type OrderStatus =| "created"| "purchase_indent"| "production"| "testing"| "inspection"| "dispatch"| "client_received";

export interface OrderItem {
  id: string;
  order_id: string;
  inventory_id: string | null;
  custom_item_name: string | null;
  serial_number?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
  inventory?: Record<string, unknown> | null;
}

export interface Order {
  id: string;
  company_id: string | null;
  company_name: string | null;
  project_id: string | null;
  project_name: string | null;
  sales_person_id: string | null;
  po_number: string | null;
  so_code: string | null;
  docket_number: string | null;
  status: OrderStatus;
  files: string[];
  order_date: string | null;
  expected_dispatch_date: string | null;
  actual_dispatch_date: string | null;
  inventory_type_id: string | null;
  subtotal_amount: number;
  cgst_percent: number;
  sgst_percent: number;
  cgst_amount: number;
  sgst_amount: number;
  total_order_amount: number;
  created_at: string;
  created_by: string | null;
  created_by_name: string | null;
  updated_at: string | null;
  updated_by: string | null;
  updated_by_name: string | null;
  items: OrderItem[];
  sales_person_name: string | null;
}

export interface CreateOrderItemInput {
  inventory_id?: string;
  custom_item_name?: string;
  quantity: number;
  unit_price?: number;
  serial_number?: string;
  serial_numbers?: string[];
}

export interface InventoryTypeOrderItemInput {
  inventory_id: string;
  quantity?: number;
  serial_number?: string;
  serial_numbers?: string[];
}

export interface CreateOrderPayload {
  company_id: string;
  project_id: string;
  sales_person_id: string;
  po_number?: string;
  so_code: string;
  docket_number?: string;
  status?: OrderStatus;
  files?: string[];
  order_date: string;
  expected_dispatch_date?: string;
  actual_dispatch_date?: string;
  inventory_type_id?: string;
  inventory_type_items?: InventoryTypeOrderItemInput[];
  allow_negative_stock?: boolean;
  cgst_percent: number;
  sgst_percent: number;
  items: CreateOrderItemInput[];
}

export interface UpdateOrderPayload {
  company_id: string;
  project_id: string;
  sales_person_id: string;
  po_number?: string | null;
  so_code: string;
  docket_number?: string | null;
  status?: OrderStatus;
  files?: string[];
  order_date: string;
  expected_dispatch_date?: string | null;
  actual_dispatch_date?: string | null;
  inventory_type_id?: string | null;
  inventory_type_items?: InventoryTypeOrderItemInput[];
  allow_negative_stock?: boolean;
  cgst_percent: number;
  sgst_percent: number;
  items?: CreateOrderItemInput[];
}

export interface OrderFilters {
  company_id?: string;
  company_name?: string;
  project_id?: string;
  project_name?: string;
  sales_person_name?: string;
  status?: OrderStatus;
  search?: string;
  po_number?: string;
  so_code?: string;
  docket_number?: string;
  has_expected_dispatch_date?: boolean;
  has_actual_dispatch_date?: boolean;
  order_date_from?: string;
  order_date_to?: string;
  expected_dispatch_date_from?: string;
  expected_dispatch_date_to?: string;
  actual_dispatch_date_from?: string;
  actual_dispatch_date_to?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface InventoryItem {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  company_name?: string;
  model_number?: string;
  uom?: string | null;
  is_serialized?: boolean;
  is_active?: boolean;
}

export interface OrderInventoryType {
  id: string;
  type_name: string;
  description: string | null;
  is_active: boolean;
  items: InventoryTypeOrderItemInput[] | Record<string, unknown>;
}

export interface OrderProject {
  id: string;
  name: string;
  company_id: string | null;
  company_name: string | null;
  stage_name?: string | null;
}

export interface OrderSummaryProjectItem {
  project_id: string | null;
  project_name: string | null;
  total: number;
  total_amount: number;
}

export interface OrderSummary {
  total: number;
  total_amount: number;
  with_po_number: number;
  with_expected_dispatch_date: number;
  with_actual_dispatch_date: number;
  pending_dispatch_count: number;
  pending_dispatch_amount: number;
  dispatched_amount: number;
  by_status: Partial<Record<OrderStatus, number>>;
  by_project: OrderSummaryProjectItem[];
}

export interface UpdateOrderItemPayload {
  inventory_id?: string | null;
  custom_item_name?: string | null;
  quantity?: number;
  unit_price?: number;
  serial_number?: string | null;
  serial_numbers?: string[];
}

// ── Queries ───────────────────────────────────────────────────────────────────

export const useGetOrdersQuery = (params?: OrderFilters, enabled = true) =>
  useQuery({
    queryKey: ["orders", params],
    queryFn: async () => {
      const { data } = await api.get(orderEndpoints.GET_ORDERS, { params });
      return data;
    },
    enabled,
    placeholderData: (previousData) => previousData,
  });

export const useGetOrderByIdQuery = (id?: string, enabled = true) =>
  useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const { data } = await api.get(orderEndpoints.GET_ORDER_BY_ID(id!));
      return data;
    },
    enabled: enabled && !!id,
  });

export const useGetOrderSummaryQuery = (
  params?: Omit<OrderFilters, "page" | "limit" | "sortBy" | "sortOrder">,
  enabled = true,
) =>
  useQuery({
    queryKey: ["order-summary", params],
    queryFn: async () => {
      const { data } = await api.get(orderEndpoints.GET_ORDER_SUMMARY, { params });
      return data;
    },
    enabled,
    placeholderData: (previousData) => previousData,
  });

export const useGetOrderInventoryQuery = (search?: string, enabled = true) =>
  useQuery({
    queryKey: ["order-inventory", search],
    queryFn: async () => {
      const { data } = await api.get(orderEndpoints.GET_ORDER_INVENTORY, {
        params: search ? { search } : undefined,
      });
      return data;
    },
    enabled,
  });

export const useGetOrderProjectsQuery = (enabled = true) =>
  useQuery({
    queryKey: ["order-projects"],
    queryFn: async () => {
      const { data } = await api.get(orderEndpoints.GET_ORDER_PROJECTS);
      return data;
    },
    enabled,
  });

export const useGetOrderInventoryTypesQuery = (enabled = true) =>
  useQuery({
    queryKey: ["order-inventory-types"],
    queryFn: async () => {
      const { data } = await api.get(orderEndpoints.GET_ORDER_INVENTORY_TYPES);
      return data;
    },
    enabled,
  });

export const useGetOrderItemsBySerialQuery = (
  serialNumber?: string,
  enabled = true,
) =>
  useQuery({
    queryKey: ["order-items-by-serial", serialNumber],
    queryFn: async () => {
      const { data } = await api.get(
        orderEndpoints.GET_ORDER_ITEMS_BY_SERIAL(serialNumber!),
      );
      return data;
    },
    enabled: enabled && !!serialNumber,
  });

// ── Mutations ─────────────────────────────────────────────────────────────────

export const useCreateOrderMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateOrderPayload & { projectId?: string }) => {
      const { projectId, ...rest } = payload;
      const url = projectId
        ? orderEndpoints.CREATE_ORDER_FOR_PROJECT(projectId)
        : orderEndpoints.CREATE_ORDER;
      const { data } = await api.post(url, rest);
      return data;
    },
    onSuccess: () => {
      toast.success("Order created successfully");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["project-orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-summary"] });
      queryClient.invalidateQueries({ queryKey: ["order-inventory"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useUpdateOrderMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateOrderPayload }) => {
      const { data } = await api.put(orderEndpoints.UPDATE_ORDER(id), payload);
      return data;
    },
    onSuccess: (_, { id }) => {
      toast.success("Order updated successfully");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", id] });
      queryClient.invalidateQueries({ queryKey: ["order-summary"] });
      queryClient.invalidateQueries({ queryKey: ["order-inventory"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useDeleteOrderMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string; projectId?: string }) => {
      const { data } = await api.delete(orderEndpoints.DELETE_ORDER(id));
      return data;
    },
    onSuccess: () => {
      toast.success("Order deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-summary"] });
      queryClient.invalidateQueries({ queryKey: ["order-inventory"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useBulkDeleteOrdersMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderIds: string[]) => {
      const { data } = await api.delete(orderEndpoints.BULK_DELETE_ORDERS, {
        data: { orderIds },
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Orders deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-summary"] });
      queryClient.invalidateQueries({ queryKey: ["order-inventory"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useAddOrderItemsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, items }: { id: string; items: CreateOrderItemInput[] }) => {
      const { data } = await api.post(orderEndpoints.ADD_ORDER_ITEMS(id), { items });
      return data;
    },
    onSuccess: (_, { id }) => {
      toast.success("Order items added successfully");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", id] });
      queryClient.invalidateQueries({ queryKey: ["order-summary"] });
      queryClient.invalidateQueries({ queryKey: ["order-inventory"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useUpdateOrderItemMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, itemId, payload }: { id: string; itemId: string; payload: UpdateOrderItemPayload }) => {
      const { data } = await api.patch(orderEndpoints.UPDATE_ORDER_ITEM(id, itemId), payload);
      return data;
    },
    onSuccess: (_, { id }) => {
      toast.success("Order item updated successfully");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", id] });
      queryClient.invalidateQueries({ queryKey: ["order-summary"] });
      queryClient.invalidateQueries({ queryKey: ["order-inventory"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useDeleteOrderItemMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, itemId }: { id: string; itemId: string }) => {
      const { data } = await api.delete(orderEndpoints.DELETE_ORDER_ITEM(id, itemId));
      return data;
    },
    onSuccess: (_, { id }) => {
      toast.success("Order item deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", id] });
      queryClient.invalidateQueries({ queryKey: ["order-summary"] });
      queryClient.invalidateQueries({ queryKey: ["order-inventory"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};
