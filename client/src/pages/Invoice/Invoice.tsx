import { useMemo, useRef, useState, useEffect, type ReactNode } from "react";
import { useListBoardViewportSync } from "@/hooks/useViewportPrimaryViewSync";
import { Filter, Plus, Search, Pencil, Columns2, Trash2, LayoutGrid, List, MoreVertical } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import CommonTable, { type CommonColumnConfig } from "@/components/core/table/CommonTable";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import PillTabs from "@/components/common/PillTabs";
import { useAppSelector } from "@/store/hooks";
import AddInvoice from "./AddInvoice";
import InvoiceCards from "./InvoiceCards";
import {
  useListInvoicesQuery,
  useDeleteInvoiceMutation,
  type InvoiceRecord,
  type InvoiceListFilters,
} from "@/services/operations/invoice/api";
import CommonFilterPanel, { type FilterValues, TODAY_INPUT_DATE } from "@/components/core/table/CommonFilterPanel";
import InvoiceSkeleton from "./InvoiceSkeleton";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import { api } from "@/services/api";
import { userEndpoints, orderEndpoints } from "@/services/endpoints";
import type { GetUsersResponse } from "@/types/user";
import { getProjectOptions } from "@/services/operations/project/api";

const filterTabs = [
  { key: "all", label: "All" },
  { key: "generated", label: "Draft" },
  { key: "partially_paid", label: "Unpaid" },
  { key: "paid", label: "Paid" },
];

const statusClasses: Record<string, string> = {
  paid: "text-emerald-600 dark:text-emerald-400",
  partially_paid: "text-orange-600 dark:text-orange-400",
  generated: "text-slate-500 dark:text-slate-400",
};

const statusLabels: Record<string, string> = {
  paid: "Paid",
  partially_paid: "Unpaid",
  generated: "Draft",
};


const DATE_ONLY_VALUE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const formatInvoiceDateValue = (value?: string | null) => {
  if (!value) return "—";

  const trimmedValue = value.trim();
  if (!trimmedValue) return "—";

  if (DATE_ONLY_VALUE_REGEX.test(trimmedValue)) {
    const [year, month, day] = trimmedValue.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const parsedDate = new Date(trimmedValue);
  if (Number.isNaN(parsedDate.getTime())) {
    return trimmedValue;
  }

  const formattedDate = parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return formattedDate;
};

const getInvoiceStatusKey = (invoice?: InvoiceRecord) => {
  const status = invoice?.status?.toLowerCase();
  if (status === "paid" || status === "partially_paid" || status === "generated") {
    return status;
  }

  const totalAmount = Number(invoice?.total_amount ?? 0);
  const paidAmount = Number(invoice?.paid_amount ?? 0);

  if (paidAmount > 0 && paidAmount >= totalAmount && totalAmount > 0) {
    return "paid";
  }

  if (paidAmount > 0) {
    return "partially_paid";
  }

  return "generated";
};

const trimToUndefined = (value: unknown) => {
  const trimmed = String(value ?? "").trim();
  return trimmed || undefined;
};

const sanitizeInvoiceFilters = (val: FilterValues): FilterValues => {
  if (!val) return {};
  // These filters are intentionally not supported from the Invoice filter drawer.
  // Search is handled by the top search input; IDs are not exposed for invoices.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { search, company_id, order_id, project_id, ...rest } = val;
  return rest;
};

const loadUserOptions = async (inputValue: string) => {
  try {
    const params: Record<string, any> = {
      page: 1,
      limit: 100,
    };
    if (inputValue && inputValue.trim().length >= 2) {
      params.search = inputValue.trim();
    }
    const { data } = await api.get<GetUsersResponse>(userEndpoints.GET_USER_LIST, {
      params,
    });
    let users = data.data ?? [];
    if (inputValue && inputValue.trim().length === 1) {
      const query = inputValue.trim().toLowerCase();
      users = users.filter((user) => {
        const fullName = (user.fullName || user.email).toLowerCase();
        return fullName.includes(query);
      });
    }
    return users.map((user) => ({ value: user.id, label: user.fullName || user.email }));
  } catch (error) {
    console.error("Failed to load user options", error);
    return [];
  }
};

const invoiceUserNameToId = new Map<string, string>();

const loadUserNameOptions = async (inputValue: string) => {
  const options = await loadUserOptions(inputValue);
  options.forEach((option) => invoiceUserNameToId.set(option.label, option.value));
  return options.map((option) => ({ value: option.label, label: option.label }));
};

const loadProjectNameOptions = async (inputValue: string) => {
  try {
    const response = await getProjectOptions({
      search: inputValue,
      limit: 10,
    });
    return response.map((opt) => ({
      value: opt.label,
      label: opt.label,
    }));
  } catch (error) {
    console.error("Failed to load project filter options", error);
    return [];
  }
};

const loadOrderOptions = async (inputValue: string) => {
  try {
    const { data } = await api.get(orderEndpoints.GET_ORDERS, {
      params: {
        search: inputValue.trim() || undefined,
        limit: 50,
      },
    });
    const orders = data?.data ?? data?.orders ?? [];
    return orders
      .filter((order: any) => order.po_number)
      .map((order: any) => ({
        value: order.po_number,
        label: order.po_number,
      }));
  } catch (error) {
    console.error("Failed to load order options", error);
    return [];
  }
};

const loadSalesPersonOptions = async (inputValue: string) => {
  try {
    const params: Record<string, any> = {
      limit: 100,
      department: "sales",
    };
    if (inputValue && inputValue.trim().length >= 2) {
      params.search = inputValue.trim();
    }
    const response = await api.get<GetUsersResponse>(userEndpoints.GET_USER_LIST, {
      params,
    });
    let users = response.data?.data ?? [];
    if (inputValue && inputValue.trim().length === 1) {
      const query = inputValue.trim().toLowerCase();
      users = users.filter((user) => {
        const fullName = (user.fullName || `${user.firstName} ${user.lastName}`).toLowerCase();
        return fullName.includes(query);
      });
    }
    return users.map((user) => ({
      value: user.fullName || `${user.firstName} ${user.lastName}`,
      label: user.fullName || `${user.firstName} ${user.lastName}`,
    }));
  } catch (error) {
    console.error("Failed to load sales person filter options", error);
    return [];
  }
};

const INVOICE_ENTITY_KEY = "invoices";
const getInvoiceColumnsKey = (entity: string) => `${entity}TableColumns`;
const getInvoiceColumnOrderKey = (entity: string) => `${entity}TableColumnOrder`;

const hasInvoicePermission = (
  role: string | null | undefined,
  permissions: string[] | null | undefined,
  allowedPermissions: string[],
) =>
  Boolean(
    role === "super_admin" ||
    permissions?.includes("*") ||
    allowedPermissions.some((permission) => permissions?.includes(permission)),
  );

const INVOICE_FILTER_FIELDS = [
  { key: "created_by", label: "Created By", type: "select" as const, placeholder: "Search users...", asyncLoadOptions: loadUserNameOptions },
  { key: "project_name", label: "Project", type: "select" as const, placeholder: "Search projects...", asyncLoadOptions: loadProjectNameOptions },
  { key: "po_number", label: "Order", type: "select" as const, placeholder: "Search orders...", asyncLoadOptions: loadOrderOptions },
  { key: "sales_person_name", label: "Sales Representative", type: "select" as const, placeholder: "Search sales reps...", asyncLoadOptions: loadSalesPersonOptions },
  { key: "pi_date_from", label: "PI Date From", type: "date" as const, max: () => TODAY_INPUT_DATE },
  { key: "pi_date_to", label: "PI Date To", type: "date" as const, min: (filters: FilterValues) => filters.pi_date_from || undefined, max: () => TODAY_INPUT_DATE },
  { key: "created_at_from", label: "Created From", type: "date" as const, max: () => TODAY_INPUT_DATE },
  { key: "created_at_to", label: "Created To", type: "date" as const, min: (filters: FilterValues) => filters.created_at_from || undefined, max: () => TODAY_INPUT_DATE },
  { key: "updated_at_from", label: "Updated From", type: "date" as const, max: () => TODAY_INPUT_DATE },
  { key: "updated_at_to", label: "Updated To", type: "date" as const, min: (filters: FilterValues) => filters.updated_at_from || undefined, max: () => TODAY_INPUT_DATE },
  {
    key: "status", label: "Status", type: "select" as const,
    placeholder: "Select status...",
    asyncLoadOptions: async (inputValue: string) => {
      const opts = [
        { value: "generated", label: "Draft" },
        { value: "partially_paid", label: "Unpaid" },
        { value: "paid", label: "Paid" },
      ];
      const q = inputValue.trim().toLowerCase();
      return q ? opts.filter((o) => o.label.toLowerCase().includes(q)) : opts;
    },
  },
];

const Invoice = () => {
  const navigate = useNavigate();
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const [showAdd, setShowAdd] = useState(false);
  const [editInvoiceId, setEditInvoiceId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState(filterTabs[0].key);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState<FilterValues>({});
  const [pendingFilters, setPendingFilters] = useState<FilterValues>({});
  const [createdByFilterId, setCreatedByFilterId] = useState("");
  const pendingFiltersRef = useRef<FilterValues>({});
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id: string | null; title: string }>({ open: false, id: null, title: "" });
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === "undefined" ? true : window.matchMedia("(min-width: 768px)").matches,
  );

  const [view, setView] = useState<"list" | "board">("list");
  useListBoardViewportSync(setView);

  const viewTabs = useMemo(() => {
    const tabs: {
      key: "list" | "board";
      title: string;
      menuLabel: string;
      icon: ReactNode;
    }[] = [
        {
          key: "list",
          title: "List view",
          menuLabel: "List",
          icon: <List className="h-4 w-4" />,
        },
        {
          key: "board",
          title: "Board view",
          menuLabel: "Board",
          icon: <LayoutGrid className="h-4 w-4" />,
        },

      ];
    return tabs;
  }, []);
  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(searchTerm.trim()); setPage(1); }, searchTerm.trim() ? 500 : 0);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const handleChange = (event: MediaQueryListEvent) => {
      setIsDesktop(event.matches);
    };

    setIsDesktop(mediaQuery.matches);

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  const handleFiltersChange = (val: FilterValues) => {
    const sanitized = sanitizeInvoiceFilters(val);
    setPendingFilters(sanitized);
    pendingFiltersRef.current = sanitized;
  };

  const handleApplyFilters = () => {
    const sanitized = sanitizeInvoiceFilters(pendingFiltersRef.current);
    setCreatedByFilterId(sanitized.created_by ? invoiceUserNameToId.get(sanitized.created_by) || "" : "");
    setFilters(sanitized);
    setPage(1);
    setShowFilterPanel(false);
  };

  const handleClearFilters = () => {
    setPendingFilters({});
    pendingFiltersRef.current = {};
    setFilters({});
    setCreatedByFilterId("");
    setPage(1);
  };

  useEffect(() => {
    const userName = filters.created_by?.trim();
    if (!userName) {
      setCreatedByFilterId("");
      return;
    }

    const cachedId = invoiceUserNameToId.get(userName);
    if (cachedId) {
      setCreatedByFilterId(cachedId);
      return;
    }

    let cancelled = false;
    loadUserOptions(userName).then((options) => {
      options.forEach((option) => invoiceUserNameToId.set(option.label, option.value));
      const resolved = options.find((option) => option.label === userName) ?? options[0];
      if (!cancelled) setCreatedByFilterId(resolved?.value ?? "");
    });

    return () => {
      cancelled = true;
    };
  }, [filters.created_by]);

  const effectiveStatus =
    trimToUndefined(filters.status) ||
    (activeFilter !== "all" ? activeFilter : undefined);

  const queryParams = useMemo<InvoiceListFilters>(() => ({
    search: trimToUndefined(debouncedSearch),
    status:
      effectiveStatus === "generated" ||
        effectiveStatus === "partially_paid" ||
        effectiveStatus === "paid"
        ? effectiveStatus
        : undefined,
    created_by: trimToUndefined(createdByFilterId),
    project_name: trimToUndefined(filters.project_name),
    so_code: trimToUndefined(filters.so_code),
    po_number: trimToUndefined(filters.po_number),
    sales_person_name: trimToUndefined(filters.sales_person_name),
    pi_date_from: trimToUndefined(filters.pi_date_from),
    pi_date_to: trimToUndefined(filters.pi_date_to),
    created_at_from: trimToUndefined(filters.created_at_from),
    created_at_to: trimToUndefined(filters.created_at_to),
    updated_at_from: trimToUndefined(filters.updated_at_from),
    updated_at_to: trimToUndefined(filters.updated_at_to),
    page,
    limit: pageSize,
  }), [createdByFilterId, debouncedSearch, effectiveStatus, filters, page, pageSize]);

  const canReadInvoices = hasInvoicePermission(
    currentUserRole,
    permissions,
    ["invoice:read", "invoice:read:assigned", "invoice:manage"],
  );
  const canCreateInvoices = hasInvoicePermission(
    currentUserRole,
    permissions,
    ["invoice:create", "invoice:create:assigned", "invoice:manage"],
  );
  const canUpdateInvoices = hasInvoicePermission(
    currentUserRole,
    permissions,
    ["invoice:update", "invoice:update:assigned", "invoice:manage"],
  );
  const canDeleteInvoices = hasInvoicePermission(
    currentUserRole,
    permissions,
    ["invoice:delete"],
  );

  const { data, isLoading } = useListInvoicesQuery(queryParams, canReadInvoices);
  const deleteInvoiceMutation = useDeleteInvoiceMutation();

  const invoices = useMemo<InvoiceRecord[]>(
    () => data?.data ?? data?.invoices ?? [],
    [data?.data, data?.invoices],
  );
  const total = data?.total ?? data?.meta?.pagination?.total ?? invoices.length;
  const totalPages = Math.max(
    1,
    data?.totalPages ?? data?.meta?.pagination?.totalPages ?? Math.ceil(total / pageSize),
  );
  const safePage = Math.min(page, totalPages);

  const renderLinkedCell = ({
    label,
    onClick,
    title,
    className = "",
  }: {
    label?: string | null;
    onClick?: () => void;
    title: string;
    className?: string;
  }) => {
    const text = label?.trim();

    if (!text || !onClick) {
      return <span>{text || "—"}</span>;
    }

    return (
      <button
        type="button"
        data-no-row-click="true"
        onClick={(event) => {
          event.stopPropagation();
          onClick();
        }}
        title={title}
        className={`text-brand-600 hover:underline ${className}`}
      >
        {text}
      </button>
    );
  };

  const columnsDef = useMemo<CommonColumnConfig[]>(() => [
    {
      field: "pi_number",
      headerName: "Invoice Number",
      visible: true,
      minWidth: 200,
      pinned: isDesktop ? "left" : undefined,
      disableRowClick: true,
      cellRenderer: ({ value, data: row }: { value?: string; data?: InvoiceRecord }) =>
        renderLinkedCell({
          label: value,
          onClick: row?.id ? () => navigate(`/invoices/${row.id}/pdf`) : undefined,
          title: value ? `Open invoice ${value}` : "Open invoice",
        }),
    },
    {
      field: "pi_date", headerName: "Date", visible: true, minWidth: 200,
      cellRenderer: ({ value }: { value?: string }) => {
        return <span>{formatInvoiceDateValue(value)}</span>;
      },
    },
    {
      field: "po_number", headerName: "PO Number", visible: true, minWidth: 120, disableRowClick: true,
      cellRenderer: ({ value, data: row }: { value?: string; data?: InvoiceRecord }) =>
        renderLinkedCell({
          label: value,
          onClick: row?.order_id ? () => navigate(`/order/${row.order_id}`) : undefined,
          title: value ? `Open order ${value}` : "Open order",
        }),
    },
    {
      field: "sales_person_name",
      headerName: "Sales Representative",
      visible: true,
      minWidth: 150,
    },
    {
      field: "po_date", headerName: "PO Date", visible: false, minWidth: 200,
      cellRenderer: ({ value }: { value?: string }) => {
        return (
          <span className="text-xs text-neutral-800 dark:text-neutral-200">
            {formatInvoiceDateValue(value)}
          </span>
        );
      },
    },
    {
      field: "company_name",
      headerName: "Company",
      visible: true,
      minWidth: 180,
      disableRowClick: true,
      cellRenderer: ({ value, data: row }: { value?: string; data?: InvoiceRecord }) =>
        renderLinkedCell({
          label: value,
          onClick: row?.company_id ? () => navigate(`/companies/${row.company_id}`) : undefined,
          title: value ? `Open company ${value}` : "Open company",
        }),
    },
    {
      field: "project_name",
      headerName: "Project",
      visible: true,
      minWidth: 180,
      disableRowClick: true,
      cellRenderer: ({ value, data: row }: { value?: string; data?: InvoiceRecord }) =>
        renderLinkedCell({
          label: value,
          onClick: row?.project_id ? () => navigate(`/projects/${row.project_id}`) : undefined,
          title: value ? `Open project ${value}` : "Open project",
        }),
    },
    { field: "customer_name", headerName: "Customer", visible: true, minWidth: 200 },
    {
      field: "created_by_name", headerName: "Created By", visible: true, minWidth: 150,
      cellRenderer: ({ value, data: row }: { value?: string; data?: InvoiceRecord }) => (
        <div className="flex h-full items-center" data-no-row-click="true">
          {row?.created_by ? (
            <Link to={`/profile?userId=${row.created_by}`} className="text-brand-600 hover:underline dark:text-brand-400">
              {value ?? "—"}
            </Link>
          ) : (
            <span className="text-sm">{value ?? "—"}</span>
          )}
        </div>
      ),
    },
    {
      field: "total_amount", headerName: "Amount", visible: true, minWidth: 120,
      cellRenderer: ({ value }: { value?: number }) =>
        <span>{(value)}</span>,
    },
    {
      field: "advance_percent", headerName: "Advance %", visible: true, minWidth: 120,
      cellRenderer: ({ value }: { value?: number }) =>
        <span className="text-brand-600">{value != null ? `${value}%` : "—"}</span>,
    },
    {
      field: "paid_amount", headerName: "Paid Amount", visible: true, minWidth: 140,
      cellRenderer: ({ value }: { value?: number }) =>
        <span className="text-green-700">{(value)}</span>,
    },
    {
      field: "due_amount", headerName: "Due", visible: false, minWidth: 120,
      cellRenderer: ({ value }: { value?: number }) =>
        <span>{(value)}</span>,
    },
    {
      field: "status", headerName: "Status", visible: true, minWidth: 100,
      cellRenderer: ({ value, data: row }: { value?: string; data?: InvoiceRecord }) => {
        const key = getInvoiceStatusKey(row ? { ...row, status: row.status ?? (value as InvoiceRecord["status"]) } : undefined);
        return (
          <div className="flex h-full items-center">
            <span className={`text-sm font-medium capitalize ${statusClasses[key] ?? "text-neutral-600 dark:text-neutral-400"}`}>
              {statusLabels[key] ?? value ?? "—"}
            </span>
          </div>
        );
      },
    },
    {
      field: "actions", headerName: "Actions", visible: canUpdateInvoices || canDeleteInvoices, minWidth: 110, sortable: false, disableRowClick: true,
      cellRenderer: ({ data: row }: { data?: InvoiceRecord }) => (
        <div className="flex h-full items-center gap-2" data-no-row-click="true">
          {canUpdateInvoices ? (
            <button
              type="button"
              data-no-row-click="true"
              onClick={(e) => {
                e.stopPropagation();
                if (row?.id) setEditInvoiceId(row.id);
              }}
              className="p-1.5 rounded-lg text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-600/10 transition-colors"
              title="Edit Invoice"
            >
              <Pencil className="h-4 w-4" />
            </button>
          ) : null}
          {canDeleteInvoices ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!row?.id) return;
                setConfirmDelete({ open: true, id: row.id, title: row.pi_number ?? row.id });
              }}
              className="text-red-500"
              title="Delete Invoice"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ),
    },
  ], [canDeleteInvoices, canUpdateInvoices, isDesktop, navigate, setEditInvoiceId]);

  const [columns, setColumns] = useState<CommonColumnConfig[]>(() => {
    if (typeof window === "undefined") return columnsDef.map((c) => ({ ...c }));
    try {
      const savedVisibility = window.localStorage.getItem(getInvoiceColumnsKey(INVOICE_ENTITY_KEY));
      let cols = columnsDef.map((c) => ({ ...c }));
      if (savedVisibility) {
        const parsed: Array<{ field: string; visible: boolean }> = JSON.parse(savedVisibility);
        cols = cols.map((col) => {
          const saved = parsed.find((s) => s.field === col.field);
          return saved ? { ...col, visible: saved.visible } : col;
        });
      }
      const savedOrder = window.localStorage.getItem(getInvoiceColumnOrderKey(INVOICE_ENTITY_KEY));
      if (!savedOrder) return cols;
      const order: string[] = JSON.parse(savedOrder);
      return [...cols].sort((a, b) => {
        const aIndex = order.indexOf(a.field);
        const bIndex = order.indexOf(b.field);
        if (aIndex === -1 && bIndex === -1) return 0;
        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;
        return aIndex - bIndex;
      });
    } catch {
      return columnsDef.map((c) => ({ ...c }));
    }
  });
  const columnPanelRef = useRef<{ openPanel: () => void }>(null);

  const handleColumnsChange = (updatedColumns: CommonColumnConfig[]) => {
    setColumns(updatedColumns);
    if (typeof window === "undefined") return;
    window.localStorage.setItem(
      getInvoiceColumnsKey(INVOICE_ENTITY_KEY),
      JSON.stringify(updatedColumns.map(({ field, visible }) => ({ field, visible }))),
    );
    window.localStorage.setItem(
      getInvoiceColumnOrderKey(INVOICE_ENTITY_KEY),
      JSON.stringify(updatedColumns.map(({ field }) => field)),
    );
  };

  const handleResetColumns = () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(getInvoiceColumnsKey(INVOICE_ENTITY_KEY));
      window.localStorage.removeItem(getInvoiceColumnOrderKey(INVOICE_ENTITY_KEY));
    }
    setColumns(columnsDef.map((c) => ({ ...c })));
  };

  const MobileActionsMenu = ({
    view,
    onViewChange,
    viewTabs: viewTabItems,
    canCreate,
    onAdd,
    onFilter,
    onColumns,
  }: {
    view: "list" | "board";
    onViewChange: (next: "list" | "board") => void;
    viewTabs: { key: "list" | "board"; title: string; menuLabel: string; icon: ReactNode }[];
    canCreate: boolean;
    onAdd: () => void;
    onFilter: () => void;
    onColumns: () => void;
  }) => {
    const [open, setOpen] = useState(false);

    useEffect(() => {
      const close = () => setOpen(false);
      if (!open) return;
      window.addEventListener("scroll", close, true);
      window.addEventListener("resize", close);
      return () => {
        window.removeEventListener("scroll", close, true);
        window.removeEventListener("resize", close);
      };
    }, [open]);

    return (
      <div className="relative">
        <button
          type="button"
          className="card inline-flex h-9 w-9 items-center justify-center rounded-lg p-0 shadow-sm"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          title="View options"
        >
          <MoreVertical className="h-5 w-5 text-neutral-700 dark:text-neutral-dark-900" />
        </button>
        {open ? (
          <div
            className="absolute right-0 top-[calc(100%+8px)] z-50 min-w-[170px] rounded-xl border border-neutral-200 bg-white p-1 shadow-lg dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
            role="menu"
            dir="ltr"
          >
            {viewTabItems.map((option) => {
              const active = option.key === view;
              return (
                <button
                  key={option.key}
                  type="button"
                  role="menuitem"
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold ${active
                    ? "bg-brand-600 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                    }`}
                  onClick={() => {
                    onViewChange(option.key);
                    setOpen(false);
                  }}
                >
                  <span className={`${active ? "text-white" : "text-current"}`}>{option.icon}</span>
                  <span>{option.menuLabel}</span>
                </button>
              );
            })}

            <div className="my-1 border-t border-neutral-200 dark:border-neutral-dark-300" />

            {canCreate ? (
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                onClick={() => {
                  onAdd();
                  setOpen(false);
                }}
              >
                <Plus className="h-4 w-4" />
                <span>Add Invoice</span>
              </button>
            ) : null}
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
              onClick={() => {
                onFilter();
                setOpen(false);
              }}
            >
              <Filter className="h-4 w-4" />
              <span>Filter</span>
            </button>
            {view === "list" ? (
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                onClick={() => {
                  onColumns();
                  setOpen(false);
                }}
              >
                <Columns2 className="h-4 w-4" />
                <span>Columns</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  };

  const handlePageChange = (nextPage: number, nextPageSize: number) => {
    setPage(nextPage);
    if (nextPageSize !== pageSize) setPageSize(nextPageSize);
  };

  if (!canReadInvoices) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center rounded-2xl border border-neutral-200 bg-white p-6 text-center dark:border-neutral-700 dark:bg-neutral-900">
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          You do not have permission to view invoices.
        </p>
      </div>
    );
  }

  if (isLoading) return <InvoiceSkeleton />;

  const drawerOpen = showAdd || !!editInvoiceId;
  const handleDrawerClose = () => { setShowAdd(false); setEditInvoiceId(null); };

  return (
    <div className="relative flex h-full max-h-full min-h-0 w-full flex-col overflow-hidden">
      <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-6 overflow-hidden">
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <section className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col rounded-3xl dark:border-neutralDark-200">
              <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                <div className="flex-1 min-w-[18rem] max-w-lg">
                  <Input
                    placeholder="Search invoice number, client or amount"
                    className="rounded-lg"
                    startIcon={<Search size={16} />}
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); }}
                  />
                </div>
                <PillTabs tabs={filterTabs} selected={activeFilter} onChange={(k) => { setActiveFilter(k); setPage(1); }} className="bg-transparent p-0" size="sm" />
                <div className="flex items-center gap-2 mr-[10px]">

                  {/* Mobile menu: View + Add/Filter/Columns */}
                  <div className="relative sm:hidden">
                    <MobileActionsMenu
                      view={view}
                      onViewChange={setView}
                      viewTabs={viewTabs}
                      canCreate={canCreateInvoices}
                      onAdd={() => setShowAdd(true)}
                      onFilter={() => setShowFilterPanel(true)}
                      onColumns={() => columnPanelRef.current?.openPanel()}
                    />
                  </div>

                  {/* Desktop actions */}
                  <div className="hidden sm:flex items-center gap-2">
                    {canCreateInvoices ? (
                      <Button
                        variant="primary"
                        size="sm"
                        className="flex items-center gap-2 px-4 py-2 text-sm"
                        onClick={() => setShowAdd(true)}
                      >
                        <Plus size={16} /> Add Invoice
                      </Button>
                    ) : null}
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-2 px-4 py-2 text-sm"
                      onClick={() => setShowFilterPanel(true)}
                    >
                      <Filter size={16} /> Filter
                    </Button>
                    {view === "list" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-2 px-4 py-2 text-sm"
                        onClick={() => columnPanelRef.current?.openPanel()}
                      >
                        <Columns2 size={16} /> Columns
                      </Button>
                    ) : null}
                    <div className="hidden sm:flex items-center gap-1 card rounded-lg p-1 shadow-sm" dir="ltr">
                      {viewTabs.map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          className={`h-8 rounded-md px-3 font-semibold transition-colors ${view === tab.key
                            ? "bg-brand-600 text-white"
                            : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                            }`}
                          onClick={() => setView(tab.key)}
                          title={tab.title}
                        >
                          {tab.icon}
                        </button>
                      ))}
                    </div>

                  </div>

                </div>
              </div>


              <CommonFilterPanel
                open={showFilterPanel}
                onClose={() => setShowFilterPanel(false)}
                filterFields={INVOICE_FILTER_FIELDS}
                filters={pendingFilters}
                onFiltersChange={handleFiltersChange}
                onApplyFilters={handleApplyFilters}
                onClearFilters={handleClearFilters}
                entityKey="invoices"
                defaultFilters={{}}
                title="Invoice Filters"
                className="invoice-filter-panel"
              />
              <div className="mt-1 grid min-h-0 flex-1 gap-6">
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
                  {view === "board" ? (
                    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                      <InvoiceCards
                        invoices={invoices}
                        loading={isLoading}
                        columns={columns}
                        page={safePage}
                        pageSize={pageSize}
                        total={total}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                      />
                    </div>
                  ) : (
                    <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-1">
                      <CommonTable
                        entityKey="invoices"
                        columns={columns}
                        defaultColumns={columnsDef}
                        pinSelectionColumn={isDesktop}
                        data={invoices}
                        columnSelectorTitle="Invoice columns"
                        loading={isLoading}
                        onColumnsChange={handleColumnsChange}
                        onResetColumns={handleResetColumns}
                        page={safePage}
                        pageSize={pageSize}
                        total={total}
                        totalPages={totalPages}
                        pageSizeOptions={[10, 20]}
                        onPageChange={handlePageChange}
                        rowIdField="id"
                        refColumnPanel={columnPanelRef}
                        className="invoice-table !bg-transparent !border-2 !shadow-none dark:!bg-transparent inventory-table-surface"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
      {/* ── Right-side drawer ── */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${drawerOpen ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        onClick={handleDrawerClose}
      />
      <div
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-[55rem] bg-white dark:bg-neutral-900 shadow-2xl flex flex-col border-l border-neutral-200 dark:border-neutral-700 transition-transform duration-300 ease-in-out ${drawerOpen ? "translate-x-0" : "translate-x-full"
          }`}
      >
        {(showAdd && canCreateInvoices) || (editInvoiceId && canUpdateInvoices) ? (
          <AddInvoice
            invoiceId={editInvoiceId ?? undefined}
            onClose={handleDrawerClose}
          />
        ) : null}
      </div>

      <ConfirmationDialog
        open={confirmDelete.open}
        type="danger"
        title="Delete Invoice"
        message={`Are you sure you want to delete invoice "${confirmDelete.title}"? This action cannot be undone.`}
        confirmText="Yes, Delete"
        cancelText="No, Cancel"
        isLoading={deleteInvoiceMutation.isPending}
        onClose={() => setConfirmDelete({ open: false, id: null, title: "" })}
        onConfirm={() => {
          if (confirmDelete.id) {
            deleteInvoiceMutation.mutate(confirmDelete.id, {
              onSuccess: () => setConfirmDelete({ open: false, id: null, title: "" })
            });
          }
        }}
      />

      <style>{`
        .invoice-table .ag-row-hover .ag-cell {
          cursor: pointer;
        }
      `}</style>
    </div>
  );
};

export default Invoice;
