import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, getErrorMessage, API_BASE_URL } from "../../api";
import type {
  InvoiceRecord,
  InvoiceItem,
  InvoiceListFilters,
  CreateInvoicePayload,
  UpdateInvoicePayload,
  UpdateInvoicePaymentPayload,
  GstLookupPayload,
  PrefillInvoicePayload,
  ProjectOrdersParams,
  InvoiceProjectOrder,
  InvoiceOrderHistoryParams,
  InvoiceOrderHistorySummary,
} from "@/types/invoice";

export type {
  InvoiceRecord,
  InvoiceItem,
  InvoiceListFilters,
  CreateInvoicePayload,
  UpdateInvoicePayload,
  UpdateInvoicePaymentPayload,
  GstLookupPayload,
  PrefillInvoicePayload,
  ProjectOrdersParams,
  InvoiceProjectOrder,
  InvoiceOrderHistoryParams,
  InvoiceOrderHistorySummary,
};

const BASE = "/invoices";

// ── Queries ──────────────────────────────────────────────────────────────────

export const useListInvoicesQuery = (
  params?: InvoiceListFilters,
  enabled = true,
) =>
  useQuery({
    queryKey: ["invoices", params],
    queryFn: async () => {
      const { data } = await api.get(BASE, { params });
      return data;
    },
    enabled,
  });

export const useListProjectInvoicesQuery = (params?: InvoiceListFilters, options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: ["project-invoices", params],
    queryFn: async () => {
      const { data } = await api.get(BASE, { params });
      return data;
    },
    enabled: Boolean(params?.project_id) && (options?.enabled ?? true),
  });

export const useGetInvoiceByIdQuery = (id?: string) =>
  useQuery({
    queryKey: ["invoice", id],
    queryFn: async () => {
      const { data } = await api.get(`${BASE}/${id}`);
      return data;
    },
    enabled: !!id,
  });

export const useListProjectOrdersQuery = (params?: ProjectOrdersParams) =>
  useQuery({
    queryKey: ["invoice-orders", params],
    queryFn: async () => {
      const { data } = await api.get<{ data?: InvoiceProjectOrder[]; orders?: InvoiceProjectOrder[] }>(
        `${BASE}/orders`,
        { params },
      );
      return data;
    },
    enabled: !!params?.project_id,
  });

export const useGetOrderInvoiceHistoryQuery = (
  params?: InvoiceOrderHistoryParams,
) =>
  useQuery({
    queryKey: ["invoice-order-history", params],
    queryFn: async () => {
      const { data } = await api.get<{ data?: InvoiceOrderHistorySummary }>(
        `${BASE}/order-history`,
        { params },
      );
      return data;
    },
    enabled: Boolean(params?.project_id && params?.order_id),
  });

export const useGetInvoicePdfQuery = (id?: string) =>
  useQuery({
    queryKey: ["invoice-pdf", id],
    queryFn: async () => {
      const response = await api.get(`${BASE}/${id}/pdf`, { responseType: "blob" });
      const blob = new Blob([response.data], { type: "application/pdf" });
      return URL.createObjectURL(blob);
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

export const getInvoicePdfUrl = (id: string) =>
  `${API_BASE_URL}${BASE}/${id}/pdf`;

const triggerBrowserDownload = (url: string, fileName: string) => {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
};

const isSafariBrowser = () => {
  if (typeof window === "undefined") return false;

  const userAgent = window.navigator.userAgent;
  return /Safari/i.test(userAgent) && !/Chrome|CriOS|Chromium|Android|FxiOS|EdgiOS/i.test(userAgent);
};

export const openInvoicePdfInNewTab = (id: string) => {
  const popup = window.open(getInvoicePdfUrl(id), "_blank", "noopener,noreferrer");
  if (!popup) {
    window.location.assign(getInvoicePdfUrl(id));
  }
};

export const downloadInvoicePdf = async (id: string) => {
  const fileName = `invoice-${id}.pdf`;

  try {
    const response = await api.get(`${BASE}/${id}/pdf`, { responseType: "blob" });
    const pdfBlob = new Blob([response.data], { type: "application/pdf" });
    const objectUrl = URL.createObjectURL(pdfBlob);

    if (isSafariBrowser()) {
      const popup = window.open(objectUrl, "_blank", "noopener,noreferrer");
      if (!popup) {
        window.location.assign(getInvoicePdfUrl(id));
      }
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      return;
    }

    triggerBrowserDownload(objectUrl, fileName);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
  } catch (error) {
    window.open(getInvoicePdfUrl(id), "_blank", "noopener,noreferrer");
    throw error;
  }
};

export const useDownloadInvoicePdfMutation = () =>
  useMutation({
    mutationFn: async (id: string) => {
      await downloadInvoicePdf(id);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

export const useListProjectsForInvoiceQuery = (userId?: string) =>
  useQuery({
    queryKey: ["projects-for-invoice", userId],
    queryFn: async () => {
      const params: Record<string, any> = { page: 1, limit: 100 };
      if (userId) params.assigned_to = userId;
      const { data } = await api.get("/projects/options", { params });
      return (data?.data ?? []) as { id: string; name: string }[];
    },
  });

// ── Mutations ────────────────────────────────────────────────────────────────

export const useGstLookupMutation = () =>
  useMutation({
    mutationFn: async (payload: GstLookupPayload) => {
      const { data } = await api.post(`${BASE}/gstin-lookup`, payload);
      return data;
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

export const usePrefillInvoiceMutation = () =>
  useMutation({
    mutationFn: async (payload: PrefillInvoicePayload) => {
      const { data } = await api.post(`${BASE}/prefill`, payload);
      return data;
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

export const useCreateInvoiceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateInvoicePayload) => {
      const { data } = await api.post(BASE, payload);
      return data;
    },
    onSuccess: () => {
      toast.success("Invoice created successfully");
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoice-order-history"] });
      queryClient.invalidateQueries({ queryKey: ["project-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["sales-targets"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useUpdateInvoiceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateInvoicePayload }) => {
      const { data } = await api.put(`${BASE}/${id}`, payload);
      return data;
    },
    onSuccess: (_, { id }) => {
      toast.success("Invoice updated successfully");
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoice-order-history"] });
      queryClient.invalidateQueries({ queryKey: ["project-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoice", id] });
      queryClient.invalidateQueries({ queryKey: ["sales-targets"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useUpdateInvoicePaymentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateInvoicePaymentPayload }) => {
      const { data } = await api.put(`${BASE}/${id}`, payload);
      return data;
    },
    onSuccess: (_, { id }) => {
      toast.success("Payment recorded successfully");
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoice-order-history"] });
      queryClient.invalidateQueries({ queryKey: ["invoice", id] });
      queryClient.invalidateQueries({ queryKey: ["sales-targets"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useDeleteInvoiceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete(`${BASE}/${id}`);
      return data;
    },
    onSuccess: () => {
      toast.success("Invoice deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoice-order-history"] });
      queryClient.invalidateQueries({ queryKey: ["sales-targets"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};
