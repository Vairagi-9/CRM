/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo, useEffect, useCallback } from "react";
import { unstable_batchedUpdates } from "react-dom";
import { useForm, useWatch } from "react-hook-form";
import { Trash2, X, Search } from "lucide-react";
import toast from "react-hot-toast";
import AsyncSelect from "@/components/common/AsyncSelect";
import type { Option } from "@/components/common/AsyncSelect";
import {
  useCreateInvoiceMutation,
  useUpdateInvoiceMutation,
  useGetInvoiceByIdQuery,
  useGstLookupMutation,
  usePrefillInvoiceMutation,
  useGetOrderInvoiceHistoryQuery,
  useListProjectOrdersQuery,
  useListProjectsForInvoiceQuery,
  type CreateInvoicePayload,
  type InvoiceItem,
  type InvoiceProjectOrder,
} from "@/services/operations/invoice/api";
import type { InvoiceStatus } from "@/types/invoice";
import { useAppSelector } from "@/store/hooks";
import { api } from "@/services/api";
import { toDateInputValue } from "@/utils/dateUtils";

interface Props { onClose: () => void; invoiceId?: string; projectId?: string; projectName?: string; }
type InvoiceFormState = Omit<CreateInvoicePayload, "items"> & {
  project_name?: string; order_name?: string;
  cgst_percent?: number; sgst_percent?: number;
  sales_person_id?: string | null;
  status?: InvoiceStatus;
};

const fmt = (v: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(v || 0);

const fmtDate = (value?: string | Date | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const roundCurrency = (value: number) => Math.round(value * 100) / 100;

const toStatusLabel = (status?: InvoiceStatus) =>
  status ? status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()) : "—";

const getApiErrorMessage = (error: unknown, fallback: string) => {
  const responseData =
    typeof error === "object" && error !== null && "response" in error
      ? (error as { response?: { data?: any } }).response?.data
      : undefined;

  const fieldErrors = responseData?.errors;
  if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
    const firstError = fieldErrors[0];
    if (typeof firstError === "string") return firstError;
    if (typeof firstError?.message === "string") return firstError.message;
  }

  if (typeof responseData?.message === "string" && responseData.message.trim()) {
    return responseData.message;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
};

const inputCx =
  "w-full px-3 py-2 rounded-lg text-sm border " +
  "bg-white dark:bg-neutral-dark-100 " +
  "border-neutral-200 dark:border-neutral-dark-300 " +
  "text-neutral-900 dark:text-neutral-dark-950 " +
  "placeholder-neutral-400 dark:placeholder-neutral-dark-600 " +
  "focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 " +
  "disabled:opacity-50 transition-colors";

const cellCx =
  "w-full px-2 py-1.5 rounded-md text-sm border " +
  "bg-white dark:bg-neutral-dark-100 " +
  "border-neutral-200 dark:border-neutral-dark-300 " +
  "text-neutral-900 dark:text-neutral-dark-950 " +
  "placeholder-neutral-400 dark:placeholder-neutral-dark-600 " +
  "focus:outline-none focus:border-orange-500 transition-colors";

const lockedFieldCx =
  "!cursor-not-allowed !bg-neutral-100 !text-neutral-500 " +
  "dark:!bg-neutral-dark-200 dark:!text-neutral-dark-600";

const getInputCx = (isLocked = false) => `${inputCx} ${isLocked ? lockedFieldCx : ""}`;

const getCellCx = (isLocked = false) => `${cellCx} ${isLocked ? lockedFieldCx : ""}`;

const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={"rounded-xl border bg-white dark:bg-neutral-dark-50 border-neutral-200 dark:border-neutral-dark-300 " + className}>
    {children}
  </div>
);

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950 mb-4">{children}</h3>
);

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="mt-1 text-xs text-red-500 dark:text-red-400">{message}</p> : null;

const loadUserOptions = async (inputValue: string): Promise<Option[]> => {
  const trimmedInput = inputValue.trim();
  const { data } = await api.get("/users", {
    params: {
      limit: 50,
      department:"sales",
      ...(trimmedInput ? { search: trimmedInput } : {}),
    },
  });
  const users: any[] = data?.data ?? [];
  return users
    .filter((u) => {
      const role = String(u?.roleName ?? u?.role ?? "").trim().toLowerCase();
      return role === "admin" || role === "user";
    })
    .map((u) => ({ value: u.id, label: u.fullName || u.email }));
};

const STATUS_OPTIONS: Option[] = [
  { value: "generated", label: "Generated" },
  { value: "partially_paid", label: "Partially Paid" },
  { value: "paid", label: "Paid" },
];

const loadStatusOptions = async (inputValue: string): Promise<Option[]> => {
  const q = inputValue.trim().toLowerCase();
  if (!q) return STATUS_OPTIONS;
  return STATUS_OPTIONS.filter((o) => o.label.toLowerCase().includes(q));
};

const PAYMENT_TERMS_OPTIONS: Option[] = [
  { value: "30%, 70% (Advance, Dispatch)", label: "30%, 70% (Advance, Dispatch)" },
  { value: "10%, 90% (Advance, Dispatch)", label: "10%, 90% (Advance, Dispatch)" },
  { value: "10%, 10%, 80% (Advance, Drawing Approved, Before Dispatch)", label: "10%, 10%, 80% (Advance, Drawing Approved, Before Dispatch)" },
  { value: "__other__", label: "Other" },
];

const loadPaymentTermsOptions = async (inputValue: string): Promise<Option[]> => {
  const q = inputValue.trim().toLowerCase();
  if (!q) return PAYMENT_TERMS_OPTIONS;
  return PAYMENT_TERMS_OPTIONS.filter((option) => option.label.toLowerCase().includes(q));
};

const AddInvoice = ({ onClose, invoiceId, projectId: scopedProjectId, projectName: scopedProjectName }: Props) => {
  const isEditMode = Boolean(invoiceId);
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const canSelectSalesRepresentative =
    currentUserRole === "super_admin" || currentUserRole === "admin" || currentUserRole === "user";
  const [selectedUser, setSelectedUser] = useState<Option | null>(null);
  const [prefilledOrderTotal, setPrefilledOrderTotal] = useState<number | undefined>(undefined);
  const [isCustomPaymentTerms, setIsCustomPaymentTerms] = useState(false);
  const [customPaymentTerms, setCustomPaymentTerms] = useState("");
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    control,
    reset,
    formState: { errors },
  } = useForm<InvoiceFormState>({
    defaultValues: {
      project_id: "", project_name: "", order_id: "", order_name: "",
      pi_number: "", pi_date: "",
      po_number: "", po_date: "", invoice_title: "Proforma Invoice",
      customer_name: "", customer_gstin: "", customer_address: "",
      payment_terms: "", tax_percent: 0, tax_amount: undefined,
      cgst_percent: 0, sgst_percent: 0,
      subtotal_amount: undefined, total_amount: undefined,
      advance_percent: 0, advance_amount: undefined,
      status: "generated" as InvoiceStatus,
    },
  });

  const watched = useWatch({ control });
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const itemsSubtotal = useMemo(() => items.reduce((s, i) => s + (i.amount || 0), 0), [items]);
  const summaryValues = useMemo(() => {
    const subtotal = watched.subtotal_amount ?? itemsSubtotal;
    const cgst = subtotal * ((watched.cgst_percent ?? 0) / 100);
    const sgst = subtotal * ((watched.sgst_percent ?? 0) / 100);
    const tax = cgst + sgst;
    const total = subtotal + tax;
    const advPct = watched.advance_percent ?? 0;
    const adv = roundCurrency((total * advPct) / 100);
    return {
      subtotal: roundCurrency(subtotal),
      cgst: roundCurrency(cgst),
      sgst: roundCurrency(sgst),
      tax: roundCurrency(tax),
      total: roundCurrency(total),
      adv,
    };
  }, [watched, itemsSubtotal]);
  const { subtotal, cgst, sgst, tax, total, adv } = summaryValues;

  const { mutate: createInvoice, isPending: isCreating } = useCreateInvoiceMutation();
  const { mutate: updateInvoice, isPending: isUpdating } = useUpdateInvoiceMutation();
  const isPending = isCreating || isUpdating;
  const { data: invoiceData } = useGetInvoiceByIdQuery(invoiceId);
  const { mutate: gstLookup, isPending: isGstLoading } = useGstLookupMutation();
  const { mutate: prefill } = usePrefillInvoiceMutation();
  const selectedOrderId = watched.order_id || undefined;
  const syncPaymentTermsMode = (paymentTerms?: string | null) => {
    const normalizedPaymentTerms = paymentTerms?.trim() ?? "";
    const isPreset = PAYMENT_TERMS_OPTIONS.some(
      (option) => option.value !== "__other__" && option.value === normalizedPaymentTerms,
    );

    if (normalizedPaymentTerms && !isPreset) {
      setIsCustomPaymentTerms(true);
      setCustomPaymentTerms(normalizedPaymentTerms);
      return;
    }

    setIsCustomPaymentTerms(false);
    setCustomPaymentTerms("");
  };

  // Pre-fill project when scoped to a project page
  useEffect(() => {
    if (!scopedProjectId || isEditMode) return;
    setValue("project_id", scopedProjectId, { shouldValidate: false });
    setValue("project_name", scopedProjectName ?? "");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopedProjectId, scopedProjectName, isEditMode]);

  // Populate form when editing
  useEffect(() => {
    const inv = invoiceData?.data;
    if (!inv || !isEditMode) return;
    reset({
      project_id: inv.project_id ?? "",
      order_id: inv.order_id ?? "",
      company_id: inv.company_id ?? "",
      company_name: inv.company_name ?? "",
      project_name: inv.project_name ?? "",
      order_name: inv.po_number ?? "",
      pi_number: inv.pi_number ?? "",
      pi_date: toDateInputValue(inv.pi_date),
      po_number: inv.po_number ?? "",
      po_date: toDateInputValue(inv.po_date),
      invoice_title: inv.invoice_title ?? "Proforma Invoice",
      status: (inv.status as InvoiceStatus | undefined) ?? "generated",
      customer_name: inv.customer_name ?? "",
      customer_gstin: inv.customer_gstin ?? "",
      customer_address: inv.customer_address ?? "",
      payment_terms: inv.payment_terms ?? "",
      tax_percent: inv.tax_percent ?? 0,
      cgst_percent: inv.cgst_percent ?? Number(((inv.tax_percent ?? 0) / 2).toFixed(2)),
      sgst_percent: inv.sgst_percent ?? Number(((inv.tax_percent ?? 0) / 2).toFixed(2)),
      subtotal_amount: undefined,
      advance_percent: inv.advance_percent ?? 30,
      advance_amount: inv.advance_amount,
    });
    syncPaymentTermsMode(inv.payment_terms);
    unstable_batchedUpdates(() => {
      if (inv.items?.length) setItems(inv.items.map((item: any) => ({
        desc:         item.desc         ?? item.description ?? "",
        hsn_code:     item.hsn_code     ?? "",
        unit:         item.unit         ?? "Nos",
        qty:          item.qty          ?? item.quantity   ?? 1,
        rate:         item.rate         ?? item.unit_price ?? 0,
        amount:       item.amount       ?? (item.qty ?? item.quantity ?? 1) * (item.rate ?? item.unit_price ?? 0),
        model_number: item.model_number ?? "",
      })));
      if (inv.sales_person_id) {
        setSelectedUser({
          value: inv.sales_person_id,
          label: inv.sales_person_name || inv.sales_person_id,
        });
      }
      if (inv.order_total_amount) {
        setPrefilledOrderTotal(Number(inv.order_total_amount));
      }
    });
  }, [invoiceData, isEditMode, reset]);
  const { data: projectsData, isLoading: isProjectsLoading } = useListProjectsForInvoiceQuery();
  const projects = useMemo(() => projectsData ?? [], [projectsData]);

  const [projectCache, setProjectCache] = useState<Record<string, string>>({});

  useEffect(() => {
    if (scopedProjectId && scopedProjectName) {
      setProjectCache((prev) => ({
        ...prev,
        [scopedProjectId]: scopedProjectName,
      }));
    }
  }, [scopedProjectId, scopedProjectName]);

  useEffect(() => {
    const inv = invoiceData?.data;
    if (inv?.project_id && inv?.project_name) {
      setProjectCache((prev) => ({
        ...prev,
        [inv.project_id]: inv.project_name,
      }));
    }
  }, [invoiceData]);

  useEffect(() => {
    if (projects.length) {
      setProjectCache((prev) => {
        const next = { ...prev };
        projects.forEach((p: any) => {
          next[p.id] = p.name;
        });
        return next;
      });
    }
  }, [projects]);
  const { data: ordersData, isLoading: isOrdersLoading } = useListProjectOrdersQuery(
    watched.project_id ? { project_id: watched.project_id } : undefined,
  );
  const orders = useMemo<InvoiceProjectOrder[]>(
    () => Array.isArray(ordersData) ? ordersData : (ordersData?.orders ?? ordersData?.data ?? []),
    [ordersData],
  );
  const { data: orderInvoiceHistoryData, isLoading: isOrderInvoiceHistoryLoading } = useGetOrderInvoiceHistoryQuery(
    watched.project_id && selectedOrderId
      ? {
          project_id: watched.project_id,
          order_id: selectedOrderId,
          ...(invoiceId ? { exclude_invoice_id: invoiceId } : {}),
        }
      : undefined,
  );
  const orderInvoiceHistory = orderInvoiceHistoryData?.data;
  const previousInvoices = orderInvoiceHistory?.invoices ?? [];
  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedOrderId),
    [orders, selectedOrderId],
  );
  const orderTotalAmount = useMemo(() => {
    const selectedOrderTotal = Number(selectedOrder?.total_order_amount ?? NaN);
    if (Number.isFinite(selectedOrderTotal)) return roundCurrency(selectedOrderTotal);

    const prefilledTotal = Number(prefilledOrderTotal ?? NaN);
    if (Number.isFinite(prefilledTotal)) return roundCurrency(prefilledTotal);

    const invoiceOrderTotal = Number(invoiceData?.data?.order_total_amount ?? NaN);
    return Number.isFinite(invoiceOrderTotal) ? roundCurrency(invoiceOrderTotal) : undefined;
  }, [invoiceData?.data?.order_total_amount, prefilledOrderTotal, selectedOrder?.total_order_amount]);
  const previousAdvanceTotal = useMemo(
    () => roundCurrency(Number(orderInvoiceHistory?.advance_amount ?? 0)),
    [orderInvoiceHistory?.advance_amount],
  );
  const cumulativeAdvanceTotal = useMemo(
    () => roundCurrency(previousAdvanceTotal + adv),
    [adv, previousAdvanceTotal],
  );
  const remainingBalance = useMemo(
    () => roundCurrency(Math.max(total - cumulativeAdvanceTotal, 0)),
    [cumulativeAdvanceTotal, total],
  );
  const previousAdvancePercent = useMemo(() => {
    if (!total) return 0;
    return roundCurrency((previousAdvanceTotal / total) * 100);
  }, [previousAdvanceTotal, total]);
  const previousInvoiceTotal = useMemo(
    () => roundCurrency(Number(orderInvoiceHistory?.total_amount ?? 0)),
    [orderInvoiceHistory?.total_amount],
  );
  const previousPaidTotal = useMemo(
    () => roundCurrency(Number(orderInvoiceHistory?.paid_amount ?? 0)),
    [orderInvoiceHistory?.paid_amount],
  );
  const previousDueTotal = useMemo(
    () => roundCurrency(Number(orderInvoiceHistory?.due_amount ?? 0)),
    [orderInvoiceHistory?.due_amount],
  );
  const buildFieldErrors = () => {
    const errors: Record<string, string> = {};
    const salesPersonId = canSelectSalesRepresentative
      ? selectedUser?.value
      : currentUserId;
    if (!salesPersonId) {
      errors.sales_person_id = "Sales representative is required.";
    }
    if (
      watched.cgst_percent == null ||
      Number.isNaN(watched.cgst_percent) ||
      watched.sgst_percent == null ||
      Number.isNaN(watched.sgst_percent)
    ) {
      errors.tax_percent = "GST percentage is required.";
    }
    const gstTotal = (watched.cgst_percent ?? 0) + (watched.sgst_percent ?? 0);
    if (gstTotal > 100) errors.tax_percent = "GST percentage cannot exceed 100%.";
    const advancePercent = watched.advance_percent;
    if (advancePercent == null || Number.isNaN(advancePercent)) {
      errors.advance_percent = "Advance percent is required.";
    }
    if (advancePercent != null && advancePercent <= 0) {
      errors.advance_percent = "Advance percent must be greater than 0.";
    }
    if (advancePercent != null && advancePercent > 100) {
      errors.advance_percent = "Advance percent must be between 0 and 100.";
    }
    if (orderTotalAmount != null && Math.abs(total - orderTotalAmount) > 0.01) {
      errors.total_amount = `Invoice total must exactly match the linked order total of ${fmt(orderTotalAmount)}.`;
    }
    if (orderTotalAmount != null && cumulativeAdvanceTotal - orderTotalAmount > 0.01) {
      errors.advance_percent = `Cumulative advance across invoices would become ${fmt(cumulativeAdvanceTotal)}, which exceeds the order total of ${fmt(orderTotalAmount)}.`;
    }
    if (items.length === 0) {
      errors.items = "Add at least one line item.";
    }
    return errors;
  };

  const hasFieldErrors = (errors: Record<string, string>) =>
    Object.keys(errors).length > 0;

  const updateItem = (idx: number, patch: Partial<InvoiceItem>) =>
    setItems((prev) => {
      const next = [...prev];
      const u = { ...next[idx], ...patch };
      if ("qty" in patch || "rate" in patch) u.amount = Number(u.qty) * Number(u.rate);
      next[idx] = u;
      return next;
    });

  const clearFieldError = (fieldName: string) => {
    setFieldErrors((prev) => {
      const updated = { ...prev };
      delete updated[fieldName];
      return updated;
    });
  };

  const removeItem = (i: number) => setItems((p) => p.filter((_, idx) => idx !== i));

  const handleGstLookup = () => {
    const gstin = getValues("customer_gstin");
    if (!gstin?.trim()) return;
    gstLookup({ gstin }, {
      onSuccess: (res) => {
        const d = res?.data ?? res;
        if (d.tradeNam) setValue("customer_name", d.tradeNam);
        if (d.adr) setValue("customer_address", d.adr);
      },
    });
  };

  const applyPrefill = (res: any) => {
    const d = res?.data ?? res;
    const resolvedOrderTotal = Number(d.order_total_amount ?? d.total_amount ?? NaN);
    setPrefilledOrderTotal(Number.isFinite(resolvedOrderTotal) ? resolvedOrderTotal : undefined);
    const resolvedCgstPercent =
      d.cgst_percent !== undefined ? Number(d.cgst_percent) : Number(d.tax_percent ?? 0) / 2;
    const resolvedSgstPercent =
      d.sgst_percent !== undefined ? Number(d.sgst_percent) : Number(d.tax_percent ?? 0) / 2;
    const fields: Partial<InvoiceFormState> = {
      project_name: d.project_name, order_name: d.order_name,
      company_id: d.company_id, company_name: d.company_name,
      pi_number: d.pi_number, pi_date: toDateInputValue(d.pi_date),
      po_number: d.po_number, po_date: toDateInputValue(d.po_date),
      invoice_title: d.invoice_title,
      customer_name: d.customer_name, customer_gstin: d.customer_gstin, customer_address: d.customer_address,
      payment_terms: d.payment_terms || undefined,
      tax_percent: d.tax_percent, tax_amount: d.tax_amount,
      cgst_percent: resolvedCgstPercent,
      sgst_percent: resolvedSgstPercent,
      subtotal_amount: d.subtotal_amount, total_amount: d.total_amount,
      advance_percent: d.advance_percent, advance_amount: d.advance_amount,
    };
    syncPaymentTermsMode(d.payment_terms);
    (Object.keys(fields) as (keyof InvoiceFormState)[]).forEach((k) => {
      if (fields[k] !== undefined) setValue(k as any, fields[k] as any);
    });
    if (d.items?.length) {
      setItems(d.items.map((item: any) => ({
        desc: item.desc ?? item.description ?? "", hsn_code: item.hsn_code ?? "",
        unit: item.unit ?? "Nos", qty: item.qty ?? item.quantity ?? 1,
        rate: item.rate ?? item.unit_price ?? 0, amount: item.amount ?? item.total_price ?? 0,
        model_number: item.model_number,
      })));
    }
  };

  const handleOrderSelect = (orderId: string) => {
    const sel = orders.find((order) => order.id === orderId);
    setPrefilledOrderTotal(undefined);
    clearFieldError("total_amount");
    clearFieldError("advance_percent");
    setValue("order_id", orderId, { shouldValidate: true });
    setValue("order_name", sel?.po_number ?? "");
    setValue("po_number", sel?.po_number ?? getValues("po_number"));
    setValue("po_date", toDateInputValue(sel?.order_date) || getValues("po_date"));
    const projectId = getValues("project_id");
    const gstin = getValues("customer_gstin");
    if (projectId && orderId)
      prefill({ project_id: projectId, order_id: orderId, customer_gstin: gstin || undefined }, { onSuccess: applyPrefill });
  };

  useEffect(() => {
    if (!watched.project_id || isOrdersLoading || orders.length !== 1) return;

    const onlyOrderId = orders[0]?.id;
    if (!onlyOrderId || watched.order_id === onlyOrderId) return;

    handleOrderSelect(onlyOrderId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOrdersLoading, orders, watched.order_id, watched.project_id]);

  const selectedProject = useMemo<Option | null>(() => {
    const projectId = watched.project_id;
    if (!projectId) return null;
    return {
      value: projectId,
      label: projectCache[projectId] ?? projectId,
    };
  }, [projectCache, watched.project_id]);

  const orderOptions = useMemo<Option[]>(
    () => orders.map((order) => ({ value: order.id, label: order.po_number ?? order.id })),
    [orders],
  );
  const selectedOrderOption = useMemo<Option | null>(() => {
    const orderId = watched.order_id;
    if (!orderId) return null;
    return orderOptions.find((opt) => opt.value === orderId) ?? null;
  }, [orderOptions, watched.order_id]);
  const selectedPaymentTermsOption = useMemo<Option | null>(() => {
    const paymentTerms = watched.payment_terms?.trim();
    if (isCustomPaymentTerms) {
      return PAYMENT_TERMS_OPTIONS.find((option) => option.value === "__other__") ?? null;
    }
    if (!paymentTerms) return null;
    return PAYMENT_TERMS_OPTIONS.find((option) => option.value === paymentTerms) ?? null;
  }, [isCustomPaymentTerms, watched.payment_terms]);

  const loadProjectOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    try {
      const trimmedInput = inputValue.trim();
      const { data } = await api.get("/projects/options", {
        params: {
          search: trimmedInput || undefined,
          limit: 100,
          sortBy: "name",
          sortOrder: "asc",
        },
      });
      const list = (data?.data ?? []) as { id: string; name: string }[];
      
      setProjectCache((prev) => {
        const next = { ...prev };
        list.forEach((p) => {
          next[p.id] = p.name;
        });
        return next;
      });

      return list.map((p) => ({ value: p.id, label: p.name }));
    } catch {
      return [];
    }
  }, []);

  const loadOrderOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    const q = inputValue.trim().toLowerCase();
    if (!q) return orderOptions;
    return orderOptions.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [orderOptions]);

  const isStatusOnlyEditMode = isEditMode;
  const isCreateMode = !isEditMode;
  const areLineItemsReadOnly = isStatusOnlyEditMode || Boolean(selectedOrderId);

  const onSubmit = (data: InvoiceFormState) => {
    const errors = buildFieldErrors();
    if (hasFieldErrors(errors)) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const taxPct = roundCurrency((data.cgst_percent ?? 0) + (data.sgst_percent ?? 0));
    const taxAmt = roundCurrency(tax);
    const totalAmt = roundCurrency(total);
    const advPct = roundCurrency(data.advance_percent ?? 0);
    const advAmt = roundCurrency(adv);
    const salesPersonId = canSelectSalesRepresentative
      ? selectedUser?.value ?? null
      : currentUserId;
    const {
      total_amount: totalAmountToOmit,
      advance_percent: advancePercentToOmit,
      advance_amount: advanceAmountToOmit,
      ...rest
    } = data;
    void totalAmountToOmit;
    void advancePercentToOmit;
    void advanceAmountToOmit;
    const payload: CreateInvoicePayload = {
      ...rest, subtotal_amount: subtotal, computed_subtotal_amount: subtotal,
      tax_percent: taxPct, tax_amount: taxAmt, total_amount: totalAmt,
      advance_percent: advPct, advance_amount: advAmt,
      sales_person_id: salesPersonId,
      status: data.status,
      items: items.map((item, i) => ({
        sr_no: i + 1, desc: item.desc ?? "", unit: item.unit ?? "Nos",
        qty: item.qty ?? 1, rate: item.rate ?? 0, amount: item.amount ?? 0,
        hsn_code: item.hsn_code, model_number: item.model_number,
      })),
    };
    if (isEditMode && invoiceId) {
      updateInvoice(
        { id: invoiceId, payload },
        {
          onSuccess: onClose,
          onError: (error) => {
            toast.error(
              getApiErrorMessage(error, "Unable to update invoice. Please check the form."),
            );
          },
        },
      );
    } else {
      createInvoice(payload, {
        onSuccess: onClose,
        onError: (error) => {
          toast.error(
            getApiErrorMessage(error, "Unable to create invoice. Please check the form."),
          );
        },
      });
    }
  };

  const onInvalidSubmit = () => {
    setFieldErrors(buildFieldErrors());
  };

  return (
    <form className="flex flex-col h-full" onSubmit={handleSubmit(onSubmit, onInvalidSubmit)}>

      {/* DRAWER HEADER */}
      <div className="flex items-center justify-between px-6 py-5 bg-white dark:bg-neutral-dark-50 border-b border-neutral-200 dark:border-neutral-dark-300 shrink-0">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">
            {isEditMode ? "Edit Invoice" : "Create Invoice"}
          </h2>
          <p className="text-[13px] text-neutral-500 dark:text-neutral-dark-600 mt-0.5">Fill in the details below</p>
        </div>
        <button type="button" onClick={onClose}
          className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
          <X size={20} />
        </button>
      </div>

      {/* BODY */}
      <div className="hide-scrollbar flex-1 overflow-y-auto bg-white dark:bg-neutral-900">
        <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">

          {/* 1. SOURCE */}
          <Card className="p-6">
            <SectionTitle>Source</SectionTitle>
            {canSelectSalesRepresentative && (
              <div className="mb-4">
                <AsyncSelect
                  label="Sales Representative"
                  star
                  loadOptions={loadUserOptions}
                  value={selectedUser}
                  isDisabled={isStatusOnlyEditMode}
                  onChange={(opt) => {
                    setSelectedUser(opt as Option | null);
                    clearFieldError("sales_person_id");
                    clearFieldError("total_amount");
                    clearFieldError("advance_percent");
                    if (!scopedProjectId) setValue("project_id", "");
                    setValue("order_id", "");
                  }}
                  placeholder="Search user..."
                  errors={fieldErrors.sales_person_id ? { message: fieldErrors.sales_person_id } : undefined}
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <input type="hidden" {...register("project_id", { required: "Project is required." })} />
                <AsyncSelect
                  label="Project"
                  star
                  loadOptions={loadProjectOptions}
                  value={selectedProject}
                  isDisabled={isStatusOnlyEditMode || isProjectsLoading || Boolean(scopedProjectId)}
                  onChange={(opt) => {
                    const projectId = (opt as Option | null)?.value ?? "";
                    const sel = projects.find((p: any) => p.id === projectId);
                    clearFieldError("total_amount");
                    clearFieldError("advance_percent");
                    setValue("project_id", projectId, { shouldValidate: true });
                    setValue("project_name", sel?.name ?? "");
                    setValue("order_id", "", { shouldValidate: true });
                    setValue("order_name", "");
                  }}
                  placeholder={isProjectsLoading ? "Loading…" : "Search project..."}
                  errors={errors.project_id ? { message: errors.project_id.message } : undefined}
                />
              </div>
              <div>
                <input type="hidden" {...register("order_id", { required: "Order is required." })} />
                <AsyncSelect
                  label="Order"
                  star
                  loadOptions={loadOrderOptions}
                  isDisabled={isStatusOnlyEditMode || !watched.project_id || isOrdersLoading}
                  value={selectedOrderOption}
                  onChange={(opt) => {
                    const orderId = (opt as Option | null)?.value ?? "";
                    if (!orderId) {
                      setPrefilledOrderTotal(undefined);
                      clearFieldError("total_amount");
                      clearFieldError("advance_percent");
                      setValue("order_id", "", { shouldValidate: true });
                      setValue("order_name", "");
                      return;
                    }
                    handleOrderSelect(orderId);
                  }}
                  placeholder={
                    !watched.project_id
                      ? "Select project first"
                      : isOrdersLoading
                        ? "Loading…"
                        : "Search order..."
                  }
                  errors={errors.order_id ? { message: errors.order_id.message } : undefined}
                />
              </div>
            </div>
            {selectedOrderId ? (
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-600">Order Total</p>
                  <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    {orderTotalAmount != null ? fmt(orderTotalAmount) : "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-600">Existing Advance</p>
                  <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    {fmt(previousAdvanceTotal)}
                  </p>
                </div>
                <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-600">This Invoice Advance</p>
                  <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    {fmt(adv)}
                  </p>
                </div>
              </div>
            ) : null}
          </Card>

          {selectedOrderId ? (
            <Card className="p-6">
              <SectionTitle>Previous Invoices For This Order</SectionTitle>
              {isOrderInvoiceHistoryLoading ? (
                <div className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-6 text-sm text-neutral-500 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-700">
                  Loading previous invoice summary...
                </div>
              ) : previousInvoices.length > 0 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                    <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-600">Invoices</p>
                      <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                        {orderInvoiceHistory?.invoice_count ?? previousInvoices.length}
                      </p>
                    </div>
                    <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-600">Invoice Value</p>
                      <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{fmt(previousInvoiceTotal)}</p>
                    </div>
                    <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-600">Advance Total</p>
                      <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{fmt(previousAdvanceTotal)}</p>
                    </div>
                    <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-600">Outstanding Due</p>
                      <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{fmt(previousDueTotal)}</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-dark-300">
                    <table className="w-full">
                      <thead className="bg-neutral-50 dark:bg-neutral-dark-100 border-b border-neutral-200 dark:border-neutral-dark-300">
                        <tr className="text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-600">
                          <th className="px-4 py-3 text-left">Invoice No.</th>
                          <th className="px-4 py-3 text-left">Date</th>
                          <th className="px-4 py-3 text-left">Customer</th>
                          <th className="px-4 py-3 text-left">Status</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                          <th className="px-4 py-3 text-right">Advance</th>
                          <th className="px-4 py-3 text-right">Paid</th>
                          <th className="px-4 py-3 text-right">Due</th>
                        </tr>
                      </thead>
                      <tbody>
                        {previousInvoices.map((invoice) => (
                          <tr
                            key={invoice.id}
                            className="border-b border-neutral-100 text-sm text-neutral-900 transition-colors last:border-b-0 dark:border-neutral-dark-200 dark:text-neutral-dark-950"
                          >
                            <td className="px-4 py-3 font-medium">{invoice.pi_number}</td>
                            <td className="px-4 py-3">{fmtDate(invoice.pi_date ?? invoice.created_at)}</td>
                            <td className="px-4 py-3">{invoice.customer_name || "—"}</td>
                            <td className="px-4 py-3">{toStatusLabel(invoice.status)}</td>
                            <td className="px-4 py-3 text-right">{fmt(invoice.total_amount)}</td>
                            <td className="px-4 py-3 text-right">{fmt(invoice.advance_amount)}</td>
                            <td className="px-4 py-3 text-right">{fmt(invoice.paid_amount)}</td>
                            <td className="px-4 py-3 text-right">{fmt(invoice.due_amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex justify-end text-sm font-medium text-neutral-600 dark:text-neutral-dark-700">
                    <span>Total paid so far: {fmt(previousPaidTotal)}</span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-6 text-sm text-neutral-500 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-700">
                  No previous invoices were found for this order.
                </div>
              )}
            </Card>
          ) : null}

          {/* 2. INVOICE INFO */}
          <Card className="p-6">
            <SectionTitle>Invoice Information</SectionTitle>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">Invoice Title</label>
                <input
                  {...register("invoice_title", { required: "Invoice title is required." })}
                  placeholder="Proforma Invoice"
                  readOnly={isStatusOnlyEditMode}
                  className={getInputCx(isStatusOnlyEditMode)}
                />
                <FieldError message={errors.invoice_title?.message} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">Invoice No. (PI) <span className="text-red-500">*</span> </label>
                  <input
                    {...register("pi_number", { required: "Invoice number is required." })}
                    placeholder="PI-2024-001"
                    readOnly={isStatusOnlyEditMode}
                    className={getInputCx(isStatusOnlyEditMode)}
                  />
                  <FieldError message={errors.pi_number?.message} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">
                    Invoice Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    {...register("pi_date", { required: "Invoice date is required." })}
                    readOnly={isStatusOnlyEditMode}
                    className={getInputCx(isStatusOnlyEditMode)}
                  />
                  <FieldError message={errors.pi_date?.message} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">PO Number <span className="text-red-500">*</span></label>
                  <input
                    {...register("po_number", { required: "PO number is required." })}
                    placeholder="PO-12345"
                    readOnly
                    className={getInputCx(true)}
                  />
                  <FieldError message={errors.po_number?.message} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">PO Date <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    {...register("po_date", { required: "PO date is required." })}
                    readOnly={isStatusOnlyEditMode}
                    className={getInputCx(isStatusOnlyEditMode)}
                  />
                  <FieldError message={errors.po_date?.message} />
                </div>
              </div>
              <div>
                <input type="hidden" {...register("status", { required: "Status is required." })} />
                <AsyncSelect
                  label="Status"
                  star
                  isClearable={false}
                  loadOptions={loadStatusOptions}
                  value={STATUS_OPTIONS.find((o) => o.value === watched.status) ?? null}
                  onChange={(opt) => setValue("status", (opt as Option | null)?.value as InvoiceStatus ?? "generated")}
                  errors={errors.status ? { message: errors.status.message } : undefined}
                />
              </div>
            </div>
          </Card>

          {/* 3. CUSTOMER */}
          <Card className="p-6">
            <SectionTitle>Customer Details</SectionTitle>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">GSTIN <span className="text-red-500">*</span></label>
                  <input
                    {...register("customer_gstin", { required: "GSTIN is required." })}
                    placeholder="24AAHCH4590E1ZN"
                    readOnly={isStatusOnlyEditMode}
                    className={getInputCx(isStatusOnlyEditMode)}
                  />
                  <FieldError message={errors.customer_gstin?.message} />
                </div>
                <div className="flex items-end">
                  <button type="button" disabled={isStatusOnlyEditMode || !watched.customer_gstin?.trim() || isGstLoading} onClick={handleGstLookup}
                  className="px-3 py-2 border border-orange-500 text-orange-500 text-sm rounded-lg hover:bg-orange-50 dark:hover:bg-orange-900/20 disabled:cursor-not-allowed disabled:opacity-50 transition-colors">
                    <Search size={16} />
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">Company Name <span className="text-red-500">*</span></label>
                <input
                  {...register("customer_name", { required: "Company name is required." })}
                  placeholder="Customer Company Name"
                  readOnly={isStatusOnlyEditMode}
                  className={getInputCx(isStatusOnlyEditMode)}
                />
                <FieldError message={errors.customer_name?.message} />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">Billing Address <span className="text-red-500">*</span></label>
                <textarea
                  {...register("customer_address", { required: "Billing address is required." })}
                  placeholder="Complete billing address…"
                  rows={3}
                  readOnly={isStatusOnlyEditMode}
                  className={getInputCx(isStatusOnlyEditMode)}
                />
                <FieldError message={errors.customer_address?.message} />
              </div>
            </div>
          </Card>

          {/* 4. PAYMENT & TAX */}
          <Card className="p-6">
            <SectionTitle>Payment & Tax</SectionTitle>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">Payment Terms <span className="text-red-500">*</span></label>
                <input type="hidden" {...register("payment_terms", { required: "Payment terms are required." })} />
                <AsyncSelect
                  loadOptions={loadPaymentTermsOptions}
                  value={selectedPaymentTermsOption}
                  isClearable={false}
                  isDisabled={isStatusOnlyEditMode}
                  placeholder="Select payment terms..."
                  onChange={(opt) => {
                    const selectedValue = (opt as Option | null)?.value ?? "";
                    if (selectedValue === "__other__") {
                      setIsCustomPaymentTerms(true);
                      setValue("payment_terms", customPaymentTerms.trim(), { shouldValidate: true });
                      return;
                    }

                    setIsCustomPaymentTerms(false);
                    setCustomPaymentTerms("");
                    setValue("payment_terms", selectedValue, { shouldValidate: true });
                  }}
                  errors={errors.payment_terms ? { message: errors.payment_terms.message } : undefined}
                />
                {isCustomPaymentTerms ? (
                  <input
                    value={customPaymentTerms}
                    onChange={(e) => {
                      const value = e.target.value;
                      setCustomPaymentTerms(value);
                      setValue("payment_terms", value.trim(), { shouldValidate: true });
                    }}
                    placeholder="Enter custom payment terms"
                    readOnly={isStatusOnlyEditMode}
                    className={getInputCx(isStatusOnlyEditMode) + " mt-2"}
                  />
                ) : null}
                <FieldError message={errors.payment_terms?.message} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">GST % (CGST + SGST) <span className="text-red-500">*</span></label>
                  <input
                    type="number" min={0} max={18}
                    value={(watched.cgst_percent ?? 0) + (watched.sgst_percent ?? 0)}
                    readOnly={isStatusOnlyEditMode || isCreateMode}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      const clamped = Math.min(100, Math.max(0, Number.isFinite(raw) ? raw : 0));
                      const half = clamped / 2;
                      clearFieldError("tax_percent");
                      clearFieldError("total_amount");
                      clearFieldError("advance_percent");
                      setValue("cgst_percent", half);
                      setValue("sgst_percent", half);
                    }}
                    className={getInputCx(isStatusOnlyEditMode || isCreateMode)}
                  />
                  <FieldError message={fieldErrors.tax_percent} />
                  <p className="text-xs text-neutral-500 dark:text-neutral-dark-600 mt-1">CGST {watched.cgst_percent ?? 0}% + SGST {watched.sgst_percent ?? 0}%</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-dark-800 mb-1">Advance % <span className="text-red-500">*</span></label>
                  <input
                    type="number" min={0} max={100} step="0.01"
                    value={watched.advance_percent ?? 0}
                    readOnly={isStatusOnlyEditMode}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      const clamped = Math.min(100, Math.max(0, Number.isFinite(raw) ? raw : 0));
                      clearFieldError("advance_percent");
                      clearFieldError("total_amount");
                      setValue("advance_percent", clamped);
                    }}
                    className={getInputCx(isStatusOnlyEditMode)}
                  />
                  <FieldError message={fieldErrors.advance_percent} />
                </div>
              </div>
            </div>
          </Card>

          {/* 5. LINE ITEMS */}
          <Card>
            <div className="px-4 pt-3   border-b border-neutral-200 dark:border-neutral-dark-300">
              <SectionTitle>Line Items</SectionTitle>
              <FieldError message={fieldErrors.items} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-neutral-50 dark:bg-neutral-dark-100 border-b border-neutral-200 dark:border-neutral-dark-300">
                  <tr className="text-xs font-medium text-neutral-500 dark:text-neutral-dark-600 uppercase tracking-wide">
                    <th className="px-4 py-3 text-left">Description</th>
                    <th className="px-4 py-3 text-left">HSN</th>
                    <th className="px-4 py-3 text-left">Unit</th>
                    <th className="px-4 py-3 text-left">Qty</th>
                    <th className="px-4 py-3 text-left">Rate (₹)</th>
                    <th className="px-4 py-3 text-left">Model</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={idx} className="border-b border-neutral-100 dark:border-neutral-dark-200 hover:bg-neutral-50 dark:hover:bg-neutral-dark-100 transition-colors">
                      <td className="px-4 py-2"><span className="text-sm text-neutral-900 dark:text-neutral-dark-950 px-2 py-1 block">{item.desc ?? "—"}</span></td>
                      <td className="px-4 py-2"><input value={item.hsn_code ?? ""} readOnly={isStatusOnlyEditMode} onChange={(e) => updateItem(idx, { hsn_code: e.target.value })} placeholder="8537" className={getCellCx(isStatusOnlyEditMode)} /></td>
                      <td className="px-4 py-2"><input value={item.unit ?? "Nos"} readOnly onChange={(e) => updateItem(idx, { unit: e.target.value })} placeholder="Nos" className={getCellCx(true)} /></td>
                      <td className="px-4 py-2"><span className="text-sm text-neutral-900 dark:text-neutral-dark-950 px-2 py-1 block">{item.qty ?? 0}</span></td>
                      <td className="px-4 py-2"><span className="text-sm text-neutral-900 dark:text-neutral-dark-950 px-2 py-1 block">{fmt(item.rate ?? 0)}</span></td>
                      <td className="px-4 py-2"><input value={item.model_number ?? ""} readOnly onChange={(e) => updateItem(idx, { model_number: e.target.value })} placeholder="DK-110" className={getCellCx(true)} /></td>
                      <td className="px-4 py-2 text-right"><span className="text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">{fmt(item.amount ?? 0)}</span></td>
                      <td className="px-4 py-2 text-center">
                        {!areLineItemsReadOnly && items.length > 1 && (
                          <button type="button" onClick={() => removeItem(idx)} className="text-neutral-400 hover:text-red-500 dark:hover:text-red-400 transition-colors">
                            <Trash2 size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </Card>

          {/* 6. SUMMARY */}
          <Card className="p-6">
            <SectionTitle>Invoice Summary</SectionTitle>
            
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-dark-100 border border-neutral-200 dark:border-neutral-dark-300 p-4 space-y-2">
                {[
                  { label: "Subtotal", value: fmt(subtotal) },
                  { label: `CGST (${watched.cgst_percent ?? 0}%)`, value: fmt(cgst) },
                  { label: `SGST (${watched.sgst_percent ?? 0}%)`, value: fmt(sgst) },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between text-sm">
                    <span className="text-neutral-600 dark:text-neutral-dark-700">{label}</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-dark-950">{value}</span>
                  </div>
                ))}
                <div className="border-t border-neutral-200 dark:border-neutral-dark-300 pt-2">
                  <div className="flex justify-between text-base font-semibold">
                    <span className="text-neutral-900 dark:text-neutral-dark-950">Total</span>
                    <span className="text-orange-600 dark:text-orange-400">{fmt(total)}</span>
                  </div>
                </div>
                {orderTotalAmount != null ? (
                  <div className="flex justify-between text-sm">
                    <span className="text-neutral-600 dark:text-neutral-dark-700">Linked Order Total</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-dark-950">{fmt(orderTotalAmount)}</span>
                  </div>
                ) : null}
                <FieldError message={fieldErrors.total_amount} />
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-600 dark:text-neutral-dark-700">Advance ({watched.advance_percent ?? 0}%)</span>
                  <span className="text-red-600 dark:text-red-400">− {fmt(adv)}</span>
                </div>
                {previousAdvanceTotal > 0 ? (
                  <div className="flex justify-between text-sm">
                    <span className="text-neutral-600 dark:text-neutral-dark-700">Previous Advance ({previousAdvancePercent}%)</span>
                    <span className="text-red-600 dark:text-red-400">− {fmt(previousAdvanceTotal)}</span>
                  </div>
                ) : null}
                <div className="border-t border-neutral-200 dark:border-neutral-dark-300 pt-2">
                  <div className="flex justify-between text-base font-semibold">
                    <span className="text-neutral-900 dark:text-neutral-dark-950">Balance Due</span>
                    <span className="text-emerald-600 dark:text-emerald-400">{fmt(remainingBalance)}</span>
                  </div>
                </div>
              </div>
          </Card>

          {/* FOOTER */}
          <div className="flex items-center justify-end pt-2 pb-8 gap-3">
              <button type="submit" disabled={isPending}
                className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg disabled:cursor-not-allowed disabled:opacity-50 transition-colors">
                {isPending ? "Saving…" : isEditMode ? "Save Changes" : "Save & Send"}
              </button>
              <button type="button" onClick={onClose}
                className="px-5 py-2 border border-neutral-300 dark:border-neutral-dark-300 text-neutral-700 dark:text-neutral-dark-800 text-sm font-medium rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-dark-100 transition-colors">
                Cancel
              </button>
          </div>

        </div>
      </div>
    </form>
  );
};

export default AddInvoice;
