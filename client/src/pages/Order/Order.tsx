import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Columns2,
  Filter as FilterIcon,
  LayoutGrid,
  List,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import Input from "@/components/common/Input";
import CommonFilterPanel, {
  type FilterValues,
  TODAY_INPUT_DATE,
} from "@/components/core/table/CommonFilterPanel";
import CommonColumnSelectorPanel from "@/components/core/table/CommonColumnSelectorPanel";
import CommonTable, {
  type CommonColumnConfig,
} from "@/components/core/table/CommonTable";
import OrderCards from "./OrderCards";
import { useWindowSize } from "usehooks-ts";
import {
  useBulkDeleteOrdersMutation,
  useDeleteOrderMutation,
  useGetOrderProjectsQuery,
  useGetOrdersQuery,
  useGetOrderSummaryQuery,
  type Order,
  type OrderFilters,
  type OrderItem,
  type OrderProject,
  type OrderStatus,
  type OrderSummary,
} from "@/services/operations/order/api";
import { getProjectOptions } from "@/services/operations/project/api";
import { getCompanyOptions } from "@/services/operations/company/api";
import { api } from "@/services/api";
import { userEndpoints } from "@/services/endpoints";
import { useAppSelector } from "@/store/hooks";
import { CreateOrderModal, EditOrderModal } from "./OrderFormModal";
import OrderSkeleton from "./OrderSkeleton";
import { useListBoardViewportSync } from "@/hooks/useViewportPrimaryViewSync";
import OrderSummaryCards from "./OrderSummaryCards";
import {
  BOOLEAN_FILTER_OPTIONS,
  DEFAULT_ORDER_FILTERS,
  ORDER_SORT_OPTIONS,
  ORDER_TABLE_PAGE_SIZE_KEY,
  SORT_ORDER_OPTIONS,
  STATUS_FILTER_OPTIONS,
} from "./constants";
import type { OrderTabProps } from "./types";
import {
  formatAmount,
  formatDate,
  formatOrderStatus,
  getOrderTableColumnOrderKey,
  getOrderTableColumnsKey,
  getOrderTableColumnWidthKey,
  getStoredOrderPageSize,
  hasOrderPermission,
  parseBooleanFilter,
  parseStatusFilter,
  restorePersistedColumns,
  trimToUndefined,
} from "./utils";

function OrderViewMenu({
  view,
  onViewChange,
  onOpenFilters,
  onOpenColumns,
  canDelete,
  deleteDisabled,
  onDelete,
  activeFilterCount,
}: {
  view: "list" | "board";
  onViewChange: (next: "list" | "board") => void;
  onOpenFilters: () => void;
  onOpenColumns: () => void;
  canDelete: boolean;
  deleteDisabled: boolean;
  onDelete: () => void;
  activeFilterCount: number;
}) {
  const [open, setOpen] = useState(false);
  const options = useMemo(
    () => [
      { key: "list" as const, label: "List", icon: <List className="h-4 w-4" /> },
      { key: "board" as const, label: "Board", icon: <LayoutGrid className="h-4 w-4" /> },
    ],
    [],
  );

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
    <div className="relative sm:hidden">
      <button
        type="button"
        className="card inline-flex h-10 w-10 items-center justify-center rounded-lg p-0"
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
          {options.map((option) => {
            const active = option.key === view;
            return (
              <button
                key={option.key}
                type="button"
                role="menuitem"
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium ${active
                    ? "bg-brand-600 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  }`}
                onClick={() => {
                  onViewChange(option.key);
                  setOpen(false);
                }}
              >
                <span className={`${active ? "text-white" : "text-current"}`}>{option.icon}</span>
                <span>{option.label}</span>
              </button>
            );
          })}

          <div className="my-1 border-t border-neutral-200 dark:border-neutral-dark-300" />

          <button
            type="button"
            role="menuitem"
            className="relative flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
            onClick={() => {
              onOpenFilters();
              setOpen(false);
            }}
          >
            <FilterIcon className="h-4 w-4" />
            <span>Filters</span>
            {activeFilterCount > 0 ? (
              <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-2 text-[11px] font-bold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </button>

          {view === "list" ? (
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
              onClick={() => {
                onOpenColumns();
                setOpen(false);
              }}
            >
              <Columns2 className="h-4 w-4" />
              <span>Columns</span>
            </button>
          ) : null}

          {canDelete ? (
            <button
              type="button"
              role="menuitem"
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium ${deleteDisabled
                  ? "text-neutral-300 dark:text-neutral-dark-400 cursor-not-allowed"
                  : "text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                }`}
              onClick={() => {
                if (deleteDisabled) return;
                onDelete();
                setOpen(false);
              }}
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function OrderTab({ projectId, companyId }: OrderTabProps) {
  const navigate = useNavigate();
  const orderTableKey = projectId ? `project-orders-${projectId}` : "orders";
  const currentUserRole = useAppSelector(
    (state) => state.auth.user?.role ?? null,
  );
  const currentUserId = useAppSelector(
    (state) => state.auth.user?.id ?? null,
  );
  const permissions = useAppSelector((state) => state.auth.permissions);

  const [modalOpen, setModalOpen] = useState(false);
  const [editOrderId, setEditOrderId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_ORDER_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(getStoredOrderPageSize);
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [tableRenderKey, setTableRenderKey] = useState(0);
  const [columnsVersion, setColumnsVersion] = useState(0);
  const [showColumnsPanel, setShowColumnsPanel] = useState(false);
  const { width: windowWidth } = useWindowSize();

  const canReadOrders = hasOrderPermission(
    currentUserRole,
    permissions,
    "order:read",
  );
  const canCreateOrder = hasOrderPermission(
    currentUserRole,
    permissions,
    "order:create",
  );
  const canUpdateOrder = hasOrderPermission(
    currentUserRole,
    permissions,
    "order:update",
  );
  const canDeleteOrder = hasOrderPermission(
    currentUserRole,
    permissions,
    "order:delete",
  );

  const deleteMutation = useDeleteOrderMutation();
  const bulkDeleteMutation = useBulkDeleteOrdersMutation();
  const { data: projectsData } = useGetOrderProjectsQuery(
    canReadOrders || canCreateOrder || canUpdateOrder,
  );
  const projects = useMemo<OrderProject[]>(
    () =>
      Array.isArray(projectsData?.data)
        ? (projectsData.data as OrderProject[])
        : [],
    [projectsData],
  );

  const companyOptions = useMemo(
    () => [
      { value: "", label: "All Companies" },
      ...Array.from(
        new Map(
          projects
            .filter((project) => project.company_name)
            .map((project) => [project.company_name as string, project.company_name as string]),
        ),
      ).map(([value, label]) => ({ value, label })),
    ],
    [projects],
  );

  const activeCompanyNameFilter = projectId
    ? undefined
    : trimToUndefined(String(filters.company_name ?? ""));

  const activeCompanyIdFilter = useMemo(() => {
    if (!activeCompanyNameFilter) return undefined;
    const match = projects.find((project) => project.company_name === activeCompanyNameFilter);
    return match?.company_id ?? undefined;
  }, [activeCompanyNameFilter, projects]);

  const projectOptions = useMemo(
    () => [
      { value: "", label: "All Projects" },
      ...projects
        .filter((project) => !activeCompanyIdFilter || project.company_id === activeCompanyIdFilter)
        .map((project) => ({
          value: project.name,
          label: project.company_name ? `${project.name} • ${project.company_name}` : project.name,
        })),
    ],
    [projects, activeCompanyIdFilter],
  );

  const filterOptionsByInput = useCallback(
    (options: Array<{ value: string; label: string }>, inputValue: string) => {
      const query = inputValue.trim().toLowerCase();
      if (!query) return options;
      return options.filter((option) =>
        option.label.toLowerCase().includes(query),
      );
    },
    [],
  );

  const loadCompanyOptions = useMemo(
    () => async (inputValue: string) => {
      try {
        const response = await getCompanyOptions(inputValue);
        return [
          { value: "", label: "All Companies" },
          ...response.map((opt) => ({
            value: opt.label,
            label: opt.label,
          })),
        ];
      } catch (error) {
        console.error("Failed to load company filter options", error);
        return [{ value: "", label: "All Companies" }];
      }
    },
    [],
  );

  const loadProjectOptions = useMemo(
    () => async (inputValue: string) => {
      try {
        const response = await getProjectOptions({
          search: inputValue,
          limit: 10,
          company_id: activeCompanyIdFilter,
        });
        return [
          { value: "", label: "All Projects" },
          ...response.map((opt) => ({
            value: opt.label,
            label: opt.label,
          })),
        ];
      } catch (error) {
        console.error("Failed to load project filter options", error);
        return [{ value: "", label: "All Projects" }];
      }
    },
    [activeCompanyIdFilter],
  );

  const loadSalesPersonOptions = useMemo(
    () => async (inputValue: string) => {
      try {
        const params: Record<string, any> = {
          limit: 100,
          department: "sales",
        };
        if (inputValue && inputValue.trim().length >= 2) {
          params.search = inputValue.trim();
        }
        const response = await api.get(userEndpoints.GET_USER_LIST, {
          params,
        });
        let users = response.data?.data ?? [];
        if (inputValue && inputValue.trim().length === 1) {
          const query = inputValue.trim().toLowerCase();
          users = users.filter((user: any) => {
            const fullName = (user.fullName || `${user.firstName} ${user.lastName}`).toLowerCase();
            return fullName.includes(query);
          });
        }
        return users.map((user: any) => ({
          value: user.fullName || `${user.firstName} ${user.lastName}`,
          label: user.fullName || `${user.firstName} ${user.lastName}`,
        }));
      } catch (error) {
        console.error("Failed to load sales person filter options", error);
        return [];
      }
    },
    [],
  );

  const loadStatusOptions = useCallback(
    async (inputValue: string) => filterOptionsByInput(STATUS_FILTER_OPTIONS, inputValue),
    [filterOptionsByInput],
  );

  const loadExpectedDispatchOptions = useCallback(
    async (inputValue: string) => filterOptionsByInput(BOOLEAN_FILTER_OPTIONS, inputValue),
    [filterOptionsByInput],
  );

  const loadActualDispatchOptions = useCallback(
    async (inputValue: string) => filterOptionsByInput(BOOLEAN_FILTER_OPTIONS, inputValue),
    [filterOptionsByInput],
  );

  const loadSortByOptions = useCallback(
    async (inputValue: string) => filterOptionsByInput(ORDER_SORT_OPTIONS, inputValue),
    [filterOptionsByInput],
  );

  const loadSortOrderOptions = useCallback(
    async (inputValue: string) => filterOptionsByInput(SORT_ORDER_OPTIONS, inputValue),
    [filterOptionsByInput],
  );

  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedSearch(search.trim()),
      search.trim() ? 400 : 0,
    );
    return () => clearTimeout(timer);
  }, [search]);

  const [view, setView] = useState<"list" | "board">(() =>
    typeof window !== "undefined" && window.innerWidth < 768 ? "board" : "list",
  );
  useListBoardViewportSync(setView);

  const queryFilters = useMemo<OrderFilters>(() => {
    const selectedProjectId = projectId || undefined;
    const selectedCompanyId = companyId || undefined;
    const selectedCompanyName = trimToUndefined(String(filters.company_name ?? ""));
    const selectedProjectName = trimToUndefined(String(filters.project_name ?? ""));

    return {
      project_id: selectedProjectId,
      company_id: selectedCompanyId,
      ...(selectedCompanyId ? {} : { company_name: selectedCompanyName }),
      ...(selectedProjectId ? {} : { project_name: selectedProjectName }),
      sales_person_name: trimToUndefined(String(filters.sales_person_name ?? "")),
      status: parseStatusFilter(filters.status),
      has_expected_dispatch_date: parseBooleanFilter(
        filters.has_expected_dispatch_date,
      ),
      has_actual_dispatch_date: parseBooleanFilter(
        filters.has_actual_dispatch_date,
      ),
      order_date_from: trimToUndefined(String(filters.order_date_from ?? "")),
      order_date_to: trimToUndefined(String(filters.order_date_to ?? "")),
      expected_dispatch_date_from: trimToUndefined(
        String(filters.expected_dispatch_date_from ?? ""),
      ),
      expected_dispatch_date_to: trimToUndefined(
        String(filters.expected_dispatch_date_to ?? ""),
      ),
      actual_dispatch_date_from: trimToUndefined(
        String(filters.actual_dispatch_date_from ?? ""),
      ),
      actual_dispatch_date_to: trimToUndefined(
        String(filters.actual_dispatch_date_to ?? ""),
      ),
      search: debouncedSearch || undefined,
      sortBy: trimToUndefined(String(filters.sortBy ?? "")) ?? "created_at",
      sortOrder: filters.sortOrder === "asc" ? "asc" : "desc",
      page,
      limit: pageSize,
    };
  }, [filters, page, pageSize, debouncedSearch, projectId, companyId]);

  const summaryFilters = useMemo(
    () => ({
      company_id: queryFilters.company_id,
      company_name: queryFilters.company_name,
      project_id: queryFilters.project_id,
      project_name: queryFilters.project_name,
      sales_person_name: queryFilters.sales_person_name,
      status: queryFilters.status,
      has_expected_dispatch_date: queryFilters.has_expected_dispatch_date,
      has_actual_dispatch_date: queryFilters.has_actual_dispatch_date,
      order_date_from: queryFilters.order_date_from,
      order_date_to: queryFilters.order_date_to,
      expected_dispatch_date_from: queryFilters.expected_dispatch_date_from,
      expected_dispatch_date_to: queryFilters.expected_dispatch_date_to,
      actual_dispatch_date_from: queryFilters.actual_dispatch_date_from,
      actual_dispatch_date_to: queryFilters.actual_dispatch_date_to,
      search: queryFilters.search,
    }),
    [queryFilters],
  );

  const { data, isLoading } = useGetOrdersQuery(queryFilters, canReadOrders);
  const { data: summaryData, isLoading: isSummaryLoading } =
    useGetOrderSummaryQuery(summaryFilters, canReadOrders);

  const orders: Order[] = data?.data ?? [];
  const pagination = data?.meta?.pagination;
  const total = pagination?.total ?? 0;
  const totalPages =
    pagination?.totalPages ?? Math.max(1, Math.ceil(total / pageSize));
  const getNextPageAfterDeletion = (deletedCount: number) =>
    Math.max(1, Math.min(page, Math.ceil(Math.max(total - deletedCount, 0) / pageSize) || 1));

  const activeFilterCount = useMemo(
    () =>
      Object.entries(filters).filter(([key, value]) => {
        if (!value) return false;
        if (key === "sortBy" && value === DEFAULT_ORDER_FILTERS.sortBy) return false;
        if (key === "sortOrder" && value === DEFAULT_ORDER_FILTERS.sortOrder) return false;
        return true;
      }).length,
    [filters],
  );

  const filterFields = useMemo(() => {
    const fields = [];

    if (!projectId) {
      fields.push(
        {
          key: "company_name",
          label: "Company",
          type: "select" as const,
          options: companyOptions,
          placeholder: "Search company...",
          asyncLoadOptions: loadCompanyOptions,
        },
        {
          key: "project_name",
          label: "Project",
          type: "select" as const,
          options: projectOptions,
          placeholder: "Search project...",
          asyncLoadOptions: loadProjectOptions,
        },
        {
          key: "sales_person_name",
          label: "Sales Representative",
          type: "select" as const,
          placeholder: "Search sales representative...",
          asyncLoadOptions: loadSalesPersonOptions,
        },
      );
    }

    fields.push(
      {
        key: "status",
        label: "Status",
        type: "select" as const,
        options: STATUS_FILTER_OPTIONS,
        placeholder: "Search status...",
        asyncLoadOptions: loadStatusOptions,
      },
      {
        key: "order_date_from",
        label: "Order Date From",
        type: "date" as const,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "order_date_to",
        label: "Order Date To",
        type: "date" as const,
        min: (filters: FilterValues) => filters.order_date_from || undefined,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "expected_dispatch_date_from",
        label: "Expected Dispatch From",
        type: "date" as const,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "expected_dispatch_date_to",
        label: "Expected Dispatch To",
        type: "date" as const,
        min: (filters: FilterValues) => filters.expected_dispatch_date_from || undefined,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "actual_dispatch_date_from",
        label: "Actual Dispatch From",
        type: "date" as const,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "actual_dispatch_date_to",
        label: "Actual Dispatch To",
        type: "date" as const,
        min: (filters: FilterValues) => filters.actual_dispatch_date_from || undefined,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "has_expected_dispatch_date",
        label: "Has Expected Dispatch Date",
        type: "select" as const,
        options: BOOLEAN_FILTER_OPTIONS,
        placeholder: "Search options...",
        asyncLoadOptions: loadExpectedDispatchOptions,
      },
      {
        key: "has_actual_dispatch_date",
        label: "Has Actual Dispatch Date",
        type: "select" as const,
        options: BOOLEAN_FILTER_OPTIONS,
        placeholder: "Search options...",
        asyncLoadOptions: loadActualDispatchOptions,
      },
      {
        key: "sortBy",
        label: "Sort By",
        type: "select" as const,
        options: ORDER_SORT_OPTIONS,
        placeholder: "Search sort fields...",
        asyncLoadOptions: loadSortByOptions,
      },
      {
        key: "sortOrder",
        label: "Sort Order",
        type: "select" as const,
        options: SORT_ORDER_OPTIONS,
        placeholder: "Search sort order...",
        asyncLoadOptions: loadSortOrderOptions,
      },
    );

    return fields;
  }, [
    companyOptions,
    loadActualDispatchOptions,
    loadCompanyOptions,
    loadExpectedDispatchOptions,
    loadProjectOptions,
    loadSortByOptions,
    loadSortOrderOptions,
    loadStatusOptions,
    projectId,
    projectOptions,
  ]);

  const defaultColumns = useMemo<CommonColumnConfig[]>(
    () => [
      {
        field: "po_number",
        headerName: "PO Number",
        visible: true,
        minWidth: 160,
        pinned: "left",
        cellRenderer: ({ value, data }: { value?: string | null; data?: Order }) => (
          <div className="flex h-full items-center">
            {data?.id ? (
              <Link
                to={`/order/${data.id}`}
                data-no-row-click="true"
                className="text-brand-600 hover:underline"
                title={value || "Open order details"}
              >
                {value || "—"}
              </Link>
            ) : (
              <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                {value || "—"}
              </span>
            )}
          </div>
        ),
      },
      {
        field: "status",
        headerName: "Status",
        visible: true,
        minWidth: 160,
        cellRenderer: ({ value }: { value?: OrderStatus }) => (
          <div className="flex h-full items-center">
            <span>{formatOrderStatus(value)}</span>
          </div>
        ),
      },
      {
        field: "project_name",
        headerName: "Project",
        visible: true,
        minWidth: 180,
        cellRenderer: ({ value, data }: { value?: string; data?: Order }) => (
          <div className="flex h-full items-center gap-2">
            {data?.project_id ? (
              <Link
                to={`/projects/${data.project_id}`}
                data-no-row-click="true"
                className="text-sm text-brand-600 hover:underline"
                title={value ?? "Open project"}
              >
                {value ?? "—"}
              </Link>
            ) : (
              <span className="text-sm">{value ?? "—"}</span>
            )}
          </div>
        ),
      },
      {
        field: "company_name",
        headerName: "Company",
        visible: true,
        minWidth: 170,
        cellRenderer: ({ value, data }: { value?: string; data?: Order }) => (
          <div className="flex h-full items-center gap-2">
            {data?.company_id ? (
              <Link
                to={`/companies/${data.company_id}`}
                data-no-row-click="true"
                className="text-sm text-brand-600 hover:underline"
                title={value ?? "Open company"}
              >
                {value ?? "—"}
              </Link>
            ) : (
              <span className="text-sm">{value ?? "—"}</span>
            )}
          </div>
        ),
      },
      {
        field: "sales_person_name",
        headerName: "Sales Representative",
        visible: true,
        minWidth: 180,
        cellRenderer: ({ value, data }: { value?: string; data?: Order }) => (
          <div className="flex h-full items-center gap-2" data-no-row-click="true">
            {data?.sales_person_id ? (
              <Link
                to={`/profile?userId=${data.sales_person_id}`}
                className="text-sm text-brand-600 hover:underline"
                title={value ?? "Open profile"}
              >
                {value ?? "—"}
              </Link>
            ) : (
              <span className="text-sm">{value ?? "—"}</span>
            )}
          </div>
        ),
      },
      {
        field: "so_code",
        headerName: "SO Code",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: string | null }) => (
          <div className="flex h-full items-center">
            <span className="text-sm">{value || "—"}</span>
          </div>
        ),
      },
      {
        field: "docket_number",
        headerName: "Docket Number",
        visible: true,
        minWidth: 150,
        cellRenderer: ({ value }: { value?: string | null }) => (
          <div className="flex h-full items-center">
            <span className="text-sm">{value || "—"}</span>
          </div>
        ),
      },
      {
        field: "order_date",
        headerName: "Order Date",
        visible: true,
        minWidth: 150,
        cellRenderer: ({ value }: { value?: string }) => (
          <div className="flex h-full items-center gap-2">
            <span className="text-sm">{formatDate(value)}</span>
          </div>
        ),
      },
      {
        field: "expected_dispatch_date",
        headerName: "Expected Dispatch",
        visible: true,
        minWidth: 170,
        cellRenderer: ({ value }: { value?: string | null }) => (
          <div className="flex h-full items-center gap-2">
            <span className="text-sm">{formatDate(value)}</span>
          </div>
        ),
      },
      {
        field: "actual_dispatch_date",
        headerName: "Actual Dispatch",
        visible: true,
        minWidth: 160,
        cellRenderer: ({ value }: { value?: string | null }) => (
          <div className="flex h-full items-center gap-2">
            <span className="text-sm">{formatDate(value)}</span>
          </div>
        ),
      },
      {
        field: "total_order_amount",
        headerName: "Total Amount",
        visible: true,
        minWidth: 160,
        cellRenderer: ({ value }: { value?: number }) => (
          <div className="flex h-full items-center gap-1">
            <span className="text-sm font-medium text-green-700">{formatAmount(value)}</span>
          </div>
        ),
      },
      {
        field: "items",
        headerName: "Items",
        visible: true,
        minWidth: 100,
        cellRenderer: ({ value }: { value: OrderItem[] }) => (
          <div className="flex h-full items-center">
            <span className="inline-flex items-center">
              {value?.length ?? 0} item{value?.length !== 1 ? "s" : ""}
            </span>
          </div>
        ),
      },
      {
        field: "serial_numbers",
        headerName: "Serial Number",
        visible: true,
        minWidth: 190,
        cellRenderer: ({ data }: { data?: Order }) => {
          const serialNumbers = (data?.items ?? [])
            .map((item) => item.serial_number?.trim())
            .filter((value): value is string => Boolean(value));

          return (
            <div className="flex h-full items-center">
              <span
                className="truncate text-sm text-neutral-700 dark:text-neutral-dark-900"
                title={serialNumbers.length ? serialNumbers.join(", ") : "—"}
              >
                {serialNumbers.length ? serialNumbers.join(", ") : "—"}
              </span>
            </div>
          );
        },
      },
      {
        field: "files",
        headerName: "Attachments",
        visible: true,
        minWidth: 120,
        cellRenderer: ({ value }: { value?: string[] }) => (
          <div className="flex h-full items-center gap-2">
            <span className="text-sm">{value?.length ?? 0}</span>
          </div>
        ),
      },
      {
        field: "created_by_name",
        headerName: "Created By",
        visible: true,
        minWidth: 160,
        cellRenderer: ({ value, data }: { value?: string; data?: Order }) => (
          <div className="flex h-full items-center gap-2" data-no-row-click="true">
            {data?.created_by ? (
              <Link
                to={`/profile?userId=${data.created_by}`}
                className="text-brand-600 hover:underline"
              >
                {value ?? "—"}
              </Link>
            ) : (
              <span className="text-sm">{value ?? "—"}</span>
            )}
          </div>
        ),
      },
      {
        field: "created_at",
        headerName: "Created At",
        visible: true,
        minWidth: 150,
        cellRenderer: ({ value }: { value?: string }) => (
          <div className="flex h-full items-center gap-2">
            <span className="text-sm">{formatDate(value)}</span>
          </div>
        ),
      },
      {
        field: "actions",
        headerName: "Actions",
        visible: canUpdateOrder || canDeleteOrder,
        minWidth: 110,
        sortable: false,
        disableRowClick: true,
        cellRenderer: ({ data: row }: { data: Order }) => {
          const isRowOwner = row.created_by === currentUserId || row.sales_person_id === currentUserId;
          const canEditRow =
            currentUserRole === "super_admin" ||
            currentUserRole === "admin" ||
            permissions?.includes("*") ||
            permissions?.includes("order:update") ||
            (permissions?.includes("order:update:own") && isRowOwner);

          return (
            <div className="flex h-full items-center gap-1" data-no-row-click="true">
              {canEditRow ? (
                <button
                  type="button"
                  onClick={() => setEditOrderId(row.id)}
                  className="p-1.5 rounded-lg text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-600/10 transition-colors"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              ) : null}
              {canDeleteOrder ? (
                <button
                  type="button"
                  onClick={() => setOrderToDelete(row)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-red-500 transition-colors "
                  title="Delete Order"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          );
        },
      },
    ],
    [canDeleteOrder, canUpdateOrder, navigate, currentUserId, currentUserRole, permissions],
  );

  const columns = useMemo(
    () => {
      void columnsVersion;
      return restorePersistedColumns(defaultColumns, orderTableKey);
    },
    [defaultColumns, orderTableKey, columnsVersion],
  );

  const effectiveColumns = useMemo(() => {
    // Desktop pinned is fine; on mobile pinned columns make the first column "stuck".
    if (windowWidth >= 768) return columns;
    return columns.map((col) => ("pinned" in col ? { ...col, pinned: undefined } : col));
  }, [columns, windowWidth]);

  const handleColumnsChange = useCallback(
    (nextColumns: CommonColumnConfig[]) => {
      const savedColumns = nextColumns.map(({ field, visible }) => ({
        field,
        visible,
      }));
      localStorage.setItem(
        getOrderTableColumnsKey(orderTableKey),
        JSON.stringify(savedColumns),
      );
      setColumnsVersion((previous) => previous + 1);
    },
    [orderTableKey],
  );

  const handleResetColumns = useCallback(() => {
    localStorage.removeItem(getOrderTableColumnsKey(orderTableKey));
    localStorage.removeItem(getOrderTableColumnOrderKey(orderTableKey));
    localStorage.removeItem(getOrderTableColumnWidthKey(orderTableKey));
    setColumnsVersion((previous) => previous + 1);
  }, [orderTableKey]);

  if (!canReadOrders) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-700">
        You do not have permission to view orders.
      </div>
    );
  }

  if (isLoading) {
    return <OrderSkeleton />;
  }

  return (
    <div className="flex min-h-0 flex-col gap-2 overflow-x-hidden overflow-y-auto md:h-full md:max-h-full md:flex-1 md:overflow-hidden">
      <OrderSummaryCards
        summary={summaryData?.data as OrderSummary | undefined}
        loading={isSummaryLoading}
      />

      <div className="flex flex-col gap-4 py-1 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 flex-1 xl:max-w-[420px]">
          <Input
            placeholder="Search PO, SO, docket, status, project, company..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
              setSelectedOrderIds([]);
            }}
            startIcon={<Search className="h-4 w-4" />}
            className="h-10 rounded-xl"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Desktop: keep existing buttons */}
          <div className="hidden sm:flex flex-wrap items-center gap-2">

            {canCreateOrder ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => setModalOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Create Order
              </Button>
            ) : null}

            <Button
              type="button"
              variant="outline"
              onClick={() => setFilterOpen(true)}
            >
              <FilterIcon className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              ) : null}
            </Button>
            {view === "list" ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowColumnsPanel(true)}
              >
                <Columns2 className="h-4 w-4" />
                Columns
              </Button>
            ) : null}
            <div className="hidden sm:flex items-center gap-1 card rounded-lg p-1" dir="ltr">
              <button
                type="button"
                className={`h-9 rounded-md px-3 text-[13px] font-semibold transition-colors ${view === "list"
                    ? "bg-brand-600 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  }`}
                onClick={() => setView("list")}
                title="List view"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                className={`h-9 rounded-md px-3 text-[13px] font-semibold transition-colors ${view === "board"
                    ? "bg-brand-600 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  }`}
                onClick={() => setView("board")}
                title="Board view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
            {canDeleteOrder ? (
              <Button
                type="button"
                variant="danger"
                onClick={() => setBulkDeleteOpen(true)}
                disabled={selectedOrderIds.length === 0}
              >
                <Trash2 className="h-4 w-4" />
                Delete{selectedOrderIds.length > 0 ? ` (${selectedOrderIds.length})` : ""}
              </Button>
            ) : null}
          </div>

          {/* Mobile: keep Create + 3-dot on same line */}
          <div className="flex items-center gap-2 sm:hidden">
            {canCreateOrder ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => setModalOpen(true)}
                className="shrink-0"
              >
                <Plus className="h-4 w-4" />
                Create Order
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() => setFilterOpen(true)}
            >
              <FilterIcon className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              ) : null}
            </Button>
            <OrderViewMenu
              view={view}
              onViewChange={setView}
              onOpenFilters={() => setFilterOpen(true)}
              onOpenColumns={() => setShowColumnsPanel(true)}
              canDelete={canDeleteOrder}
              deleteDisabled={selectedOrderIds.length === 0}
              onDelete={() => setBulkDeleteOpen(true)}
              activeFilterCount={activeFilterCount}
            />
          </div>

        </div>
      </div>

      <CommonColumnSelectorPanel
        open={showColumnsPanel}
        onClose={() => setShowColumnsPanel(false)}
        columns={effectiveColumns}
        onColumnsChange={handleColumnsChange}
        onResetColumns={handleResetColumns}
        title="Order columns"
        entityKey={orderTableKey}
        defaultColumns={defaultColumns}
      />

      <CommonFilterPanel
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filterFields={filterFields}
        filters={filters}
        onFiltersChange={setFilters}
        onApplyFilters={() => {
          setPage(1);
          setSelectedOrderIds([]);
        }}
        onClearFilters={() => {
          setFilters(DEFAULT_ORDER_FILTERS);
          setPage(1);
          setSelectedOrderIds([]);
        }}
        defaultFilters={DEFAULT_ORDER_FILTERS}
        entityKey={projectId ? `project-orders-${projectId}` : "orders"}
        title="Order Filters"
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-visible sm:overflow-hidden">
        {view === "board" ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <OrderCards
              orders={orders}
              loading={isLoading}
              columns={effectiveColumns}
              page={pagination?.page ?? page}
              pageSize={pagination?.limit ?? pageSize}
              total={total}
              totalPages={totalPages}
              onPageChange={(nextPage: number, nextPageSize: number) => {
                if (nextPageSize !== pageSize) {
                  setPageSize(nextPageSize);
                  localStorage.setItem(ORDER_TABLE_PAGE_SIZE_KEY, String(nextPageSize));
                }
                setPage(nextPage);
                setSelectedOrderIds([]);
              }}
            />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <CommonTable
              key={tableRenderKey}
              entityKey={orderTableKey}
              columns={effectiveColumns}
              defaultColumns={defaultColumns}
              columnSelectorTitle="Order columns"
              data={orders}
              loading={isLoading}
              className="rounded-xl inventory-table-surface"
              onColumnsChange={handleColumnsChange}
              onResetColumns={handleResetColumns}
              page={pagination?.page ?? page}
              pageSize={pagination?.limit ?? pageSize}
              total={total}
              totalPages={totalPages}
              onPageChange={(nextPage: number, nextPageSize: number) => {
                if (nextPageSize !== pageSize) {
                  setPageSize(nextPageSize);
                  localStorage.setItem(ORDER_TABLE_PAGE_SIZE_KEY, String(nextPageSize));
                }
                setPage(nextPage);
                setSelectedOrderIds([]);
              }}
              onSelectionChanged={canDeleteOrder ? setSelectedOrderIds : undefined}
              getRowId={(params: { data: Order }) => params.data.id}
              gridOptions={{
                suppressCellFocus: false,
              }}
            />
          </div>
        )}
      </div>

      {canCreateOrder ? (
        <CreateOrderModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          projectId={projectId}
          companyId={companyId}
          projects={projects}
        />
      ) : null}

      {canUpdateOrder ? (
        <EditOrderModal
          open={Boolean(editOrderId)}
          orderId={editOrderId}
          onClose={() => setEditOrderId(null)}
          projectId={projectId}
          companyId={companyId}
          projects={projects}
        />
      ) : null}

      <ConfirmationDialog
        open={Boolean(orderToDelete)}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setOrderToDelete(null);
          }
        }}
        onConfirm={() => {
          if (!orderToDelete) return;

          deleteMutation.mutate(
            { id: orderToDelete.id },
            {
              onSuccess: () => {
                setOrderToDelete(null);
                setSelectedOrderIds([]);
                setPage(getNextPageAfterDeletion(1));
                setTableRenderKey((prev) => prev + 1);
              },
              onError: () => setOrderToDelete(null),
            },
          );
        }}
        title="Delete Order"
        message={
          orderToDelete
            ? `Are you sure you want to delete order "${orderToDelete.po_number || orderToDelete.id}"?`
            : ""
        }
        confirmText="Delete Order"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmationDialog
        open={bulkDeleteOpen}
        onClose={() => {
          if (!bulkDeleteMutation.isPending) {
            setBulkDeleteOpen(false);
          }
        }}
        onConfirm={() => {
          if (!selectedOrderIds.length) return;

          bulkDeleteMutation.mutate(selectedOrderIds, {
            onSuccess: () => {
              setBulkDeleteOpen(false);
              setSelectedOrderIds([]);
              setPage(getNextPageAfterDeletion(selectedOrderIds.length));
              setTableRenderKey((prev) => prev + 1);
            },
            onError: () => {
              setBulkDeleteOpen(false);
            },
          });
        }}
        title="Delete Orders"
        message={`Are you sure you want to delete ${selectedOrderIds.length} selected order(s)?`}
        confirmText="Delete Selected"
        cancelText="Cancel"
        type="danger"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  );
}
