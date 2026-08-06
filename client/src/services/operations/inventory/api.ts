import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, getErrorMessage } from "../../api";
import { inventoryEndpoints } from "../../endpoints";

export interface ProjectInventoryItem {
  order_item_id: string;
  order_id: string;
  inventory_id: string;
  serial_number?: string | null;
  quantity: number;
  unit_price: string;
  total_price: string;
  order_item_created_at: string;
  po_number: string;
  order_date: string;
  company_id: string;
  project_id: string;
  total_order_amount: string;
  order_created_at: string;
  order_created_by: string;
  order_updated_at: string;
  order_updated_by: string;
  inventory_name: string;
  inventory_category: string;
  inventory_company_name: string;
  inventory_seller_name: string;
  inventory_model_number: string;
  inventory_image: string;
  inventory_description: string;
  inventory_stock: number;
  inventory_price: string;
}

export const useGetProjectInventoryQuery = (
  projectId?: string,
  params?: { inventory_id?: string; limit?: number; page?: number },
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: ["project-inventory", projectId, params],
    queryFn: async () => {
      const { data } = await api.get(
        inventoryEndpoints.GET_BY_PROJECT(projectId!),
        { params }
      );
      return data;
    },
    enabled: !!projectId && (options?.enabled ?? true),
  });
};

export const useCreateProjectOrderMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      project_id: string;
      inventory_id: string;
      quantity: number;
      unit_price: number;
      po_number: string;
      order_date: string;
    }) => {
      const { data } = await api.post("/orders", payload);
      return data;
    },
    onSuccess: (_, variables) => {
      toast.success("Order created successfully");
      queryClient.invalidateQueries({
        queryKey: ["project-inventory", variables.project_id],
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useUpdateOrderItemMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      payload,
    }: {
      orderId: string;
      projectId: string;
      payload: { quantity?: number; unit_price?: number };
    }) => {
      const { data } = await api.put(`/orders/${orderId}`, payload);
      return data;
    },
    onSuccess: (_, variables) => {
      toast.success("Order updated successfully");
      queryClient.invalidateQueries({
        queryKey: ["project-inventory", variables.projectId],
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useDeleteOrderItemMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
    }: {
      orderId: string;
      projectId: string;
    }) => {
      const { data } = await api.delete(`/orders/${orderId}`);
      return data;
    },
    onSuccess: (_, variables) => {
      toast.success("Order deleted successfully");
      queryClient.invalidateQueries({
        queryKey: ["project-inventory", variables.projectId],
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error));
    },
  });
};
