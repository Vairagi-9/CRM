import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ExpenseSkeleton from "./ExpenseSkeleton";
import Spinner from "@/components/common/Spinner";
import {
  Columns2,
  FilterIcon,
  LayoutGrid,
  List,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import ModuleViewToggle from "@/components/common/ModuleViewToggle";
import CommonDataView from "@/components/core/table/CommonDataView";
import CommonColumnSelectorPanel from "@/components/core/table/CommonColumnSelectorPanel";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import {
  type FilterFieldConfig,
  type FilterFieldOption,
  type FilterValues,
} from "@/components/core/table/CommonFilterPanel";
import type { Expense } from "./expense.types";
import { deriveExpenseStatus } from "./expenseStatus";
import { api } from "@/services/api";
import { userEndpoints } from "@/services/endpoints";
import { useProjectsQuery, useBulkDeleteExpensesMutation } from "@/services/operations/expenseAPI";
import type { GetUsersResponse, User } from "@/types/user";
import { Link } from "react-router-dom";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import appToast from "@/components/common/toast";
import { formatErrorMessage } from "@/utils/errorFormatter";
import { useWindowSize } from "usehooks-ts";
import { useGridTheme } from "@/store/useGridTheme";

interface ExpenseHistoryPageProps {
  expenses: Expense[];
  isLoading: boolean;
  isRefreshing?: boolean;
  filters: FilterValues;
  onFiltersChange: (filters: FilterValues) => void;
  onBackToCreate: () => void;
  canCreateExpense?: boolean;
  /** Controls visibility of the bulk-delete toolbar button */
  canDeleteExpense?: boolean;
  onSelectExpense: (expense: Expense) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  /** Per-row delete permission check — renamed to avoid collision with canDeleteExpense */
  canEditExpense?: (expense: Expense) => boolean;
  canDeleteExpenseRow?: (expense: Expense) => boolean;
  // Pagination props — pass from parent if server-driven, otherwise omit for client-side
  total?: number;
  totalPages?: number;
  page?: number;
  pageSize?: number;
  onPageChange?: (page: number, pageSize: number) => void;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusBadgeMap: Record<Expense["status"], string> = {
  draft:
    "inline-flex items-center justify-center min-w-[64px] h-5 px-2 text-[10px] sm:text-[11px] leading-none font-bold rounded-full border border-neutral-500/40 text-neutral-600 bg-neutral-500/10 dark:border-neutral-700 dark:text-neutral-300 dark:bg-neutral-800/40",
  submitted:
    "inline-flex items-center justify-center min-w-[64px] h-5 px-2 text-[10px] sm:text-[11px] leading-none font-bold rounded-full border border-blue-500/40 text-blue-600 bg-blue-500/10 dark:border-blue-800 dark:text-blue-300 dark:bg-blue-950/30",
  approved:
    "inline-flex items-center justify-center min-w-[64px] h-5 px-2 text-[10px] sm:text-[11px] leading-none font-bold rounded-full border border-green-500/40 text-green-600 bg-green-500/10 dark:border-green-800 dark:text-green-300 dark:bg-green-950/30",
  partially_approved:
    "inline-flex items-center justify-center min-w-[64px] h-5 px-2 text-[10px] sm:text-[11px] leading-none font-bold rounded-full border border-orange-500/40 text-orange-600 bg-orange-500/10 dark:border-orange-800 dark:text-orange-300 dark:bg-orange-950/30",
  rejected:
    "inline-flex items-center justify-center min-w-[64px] h-5 px-2 text-[10px] sm:text-[11px] leading-none font-bold rounded-full border border-red-500/40 text-red-600 bg-red-500/10 dark:border-red-800 dark:text-red-300 dark:bg-red-950/30",
};

const statusLabelMap: Record<Expense["status"], string> = {
  draft: "Draft",
  submitted: "Submitted",
  approved: "Approved",
  partially_approved: "Partially Approved",
  rejected: "Rejected",
};

const textCellClass =
  "";

const ExpenseCodeCell = ({
  data,
  onOpen,
}: {
  data: Expense;
  onOpen: (expense: Expense) => void;
}) => (
  <div className="flex h-full items-center" data-no-row-click="true">
    <button
      type="button"
      onClick={() => onOpen(data)}
      className="text-brand-600 hover:underline dark:text-brand-400"
      title={data.so_code?.trim() || data.title || "Expense Report"}
    >
      {data.so_code?.trim() || data.title || "Expense Report"}
    </button>
  </div>
);

const ExpenseCreatorCell = ({ data }: { data: Expense }) => {
  const creatorLabel = data.created_by_name?.trim() || data.created_by || "—";

  return (
    <div className="flex h-full items-center" data-no-row-click="true">
      {data.created_by ? (
        <Link
          to={`/profile?userId=${data.created_by}`}
          className="text-brand-600 hover:underline dark:text-brand-400"
          title={creatorLabel}
        >
          {creatorLabel}
        </Link>
      ) : (
        <span className={textCellClass}>{creatorLabel}</span>
      )}
    </div>
  );
};

const StatusCell = ({ expense }: { expense: Expense }) => {
  const displayStatus = deriveExpenseStatus(expense);

  return (
    <div className="flex h-full items-center">
      <span
        className={`${statusBadgeMap[displayStatus]}`}
      >
        {statusLabelMap[displayStatus]}
      </span>
    </div>
  );
};

const AmountCell = ({ value }: { value?: number | null }) => (
  <div className="flex h-full items-center">
    <span>
      {formatCurrency(Number(value ?? 0))}
    </span>
  </div>
);

const CountCell = ({ value }: { value?: number | null }) => (
  <div className="flex h-full items-center">
    <span className={textCellClass}>{Number(value ?? 0)}</span>
  </div>
);

const DateCell = ({ value }: { value?: string | null }) => (
  <div className="flex h-full items-center">
    <span >
      {formatDate(value)}
    </span>
  </div>
);

const ActionsCell = ({
  expense,
  onEditExpense,
  onDeleteExpense,
  canEditExpense,
  canDeleteExpense,
}: {
  expense: Expense;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  canEditExpense?: (expense: Expense) => boolean;
  canDeleteExpense?: (expense: Expense) => boolean;
}) => {
  const allowEdit = canEditExpense?.(expense) ?? false;
  const allowDelete = canDeleteExpense?.(expense) ?? false;

  if (!allowEdit && !allowDelete) {
    return (
      <div className="flex h-full items-center">
        <span className="text-[12px] text-neutral-400 dark:text-neutral-dark-500">—</span>
      </div>
    );
  }

  return (
    <div className="flex h-full items-center gap-2 " data-no-row-click="true">
      {allowEdit ? (
        <button
          type="button"
          onClick={() => onEditExpense(expense)}
          className="rounded-md p-1.5 text-brand-600 transition-colors hover:bg-brand-50 dark:hover:bg-neutral-700"
          aria-label="Edit expense"
          title="Edit expense"
        >
          <Pencil className="h-4 w-4" />
        </button>
      ) : null}
      {allowDelete ? (
        <button
          type="button"
          onClick={() => onDeleteExpense(expense)}
          className="rounded-md p-1.5 text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
          aria-label="Delete expense"
          title="Delete expense"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
};

const EMPTY_FILTERS: FilterValues = {
  search: "",
  status: "",
  created_by: "",
  updated_by: "",
  approved_by: "",
  project_id: "",
  project_ids: "",
  start_date: "",
  end_date: "",
  submitted_start_date: "",
  submitted_end_date: "",
  approved_start_date: "",
  approved_end_date: "",
  updated_start_date: "",
  updated_end_date: "",
  min_total_amount: "",
  max_total_amount: "",
  min_approved_amount: "",
  max_approved_amount: "",
  has_pending_items: "",
  has_rejected_items: "",
  item_status: "",
  item_category: "",
  table_type: "",
  so_code: "",
  location: "",
  min_item_amount: "",
  max_item_amount: "",
  sortBy: "",
  sortOrder: "",
};

const EXPENSE_HISTORY_VIEW_STORAGE_KEY = "expense-history-view-preference";
const EXPENSE_HISTORY_TABLE_ENTITY_KEY = "expense-history-table";
const NON_ACTIVE_FILTER_KEYS = new Set(["page", "limit", "pageSize", "page_size", "perPage", "per_page"]);

const EXPENSE_STATUS_FILTER_OPTIONS: FilterFieldOption[] = [
  { value: "", label: "All Statuses" },
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
  { value: "approved", label: "Approved" },
  { value: "partially_approved", label: "Partially Approved" },
  { value: "rejected", label: "Rejected" },
];

const EXPENSE_ITEM_STATUS_FILTER_OPTIONS: FilterFieldOption[] = [
  { value: "", label: "All Item Statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const EXPENSE_ITEM_CATEGORY_FILTER_OPTIONS: FilterFieldOption[] = [
  { value: "", label: "All Categories" },
  { value: "travel", label: "Travel" },
  { value: "hotel", label: "Hotel Expense" },
  { value: "contractor_labour_payment", label: "Local Contractor / Labour Payment" },
  { value: "materials_consumable", label: "Material & Consumable" },
  { value: "tools_capital", label: "Tools & Capital" },
  { value: "misc_liasoning", label: "Misc / Liasoning" },
  { value: "lodging", label: "Lodging" },
  { value: "food", label: "Food" },
  { value: "other", label: "Other" },
];

const EXPENSE_TABLE_TYPE_FILTER_OPTIONS: FilterFieldOption[] = [
  { value: "", label: "All Tables" },
  { value: "TABLE_A", label: "Travelling Expense" },
  { value: "TABLE_B", label: "Food Expense" },
  { value: "TABLE_C", label: "Hotel Expense" },
  { value: "TABLE_D", label: "Local Contractor/Labour Payment" },
  { value: "TABLE_E", label: "Material & Consumable" },
  { value: "TABLE_F", label: "Tools & Capital" },
  { value: "TABLE_G", label: "Misc/Liasoning" },
];

const EXPENSE_BOOLEAN_FILTER_OPTIONS: FilterFieldOption[] = [
  { value: "", label: "Any" },
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

const EXPENSE_SORT_BY_FILTER_OPTIONS: FilterFieldOption[] = [
  { value: "", label: "Created At" },
  { value: "updated_at", label: "Updated At" },
  { value: "submitted_at", label: "Submitted At" },
  { value: "status", label: "Status" },
  { value: "total_amount", label: "Claimed Amount" },
  { value: "total_approved_amount", label: "Approved Amount" },
  { value: "amount_claimed", label: "Amount Claimed" },
  { value: "amount_passed", label: "Amount Passed" },
];

const EXPENSE_SORT_ORDER_FILTER_OPTIONS: FilterFieldOption[] = [
  { value: "", label: "Descending" },
  { value: "asc", label: "Ascending" },
  { value: "desc", label: "Descending" },
];

const filterExpenseOptions = (options: FilterFieldOption[], inputValue: string) => {
  const query = inputValue.trim().toLowerCase();
  if (!query) return options;
  return options.filter(
    (option) =>
      option.label.toLowerCase().includes(query) ||
      option.value.toLowerCase().includes(query),
  );
};

const getExpenseTableColumnsKey = (entityKey: string) => `${entityKey}TableColumns`;
const getExpenseTableColumnOrderKey = (entityKey: string) =>
  `${entityKey}TableColumnOrder`;
const getExpenseTableColumnWidthKey = (entityKey: string) =>
  `${entityKey}TableColumnWidths`;

type ExpenseColumnState = Pick<CommonColumnConfig, "field" | "visible" | "pinned">;

const restoreExpenseColumns = (
  baseColumns: CommonColumnConfig[],
  entityKey: string,
): CommonColumnConfig[] => {
  if (typeof window === "undefined") {
    return baseColumns.map((column) => ({ ...column }));
  }

  let restoredColumns = baseColumns.map((column) => ({ ...column }));

  try {
    const savedVisibility = window.localStorage.getItem(
      getExpenseTableColumnsKey(entityKey),
    );
    if (savedVisibility) {
      const parsedVisibility = JSON.parse(savedVisibility) as Array<{
        field: string;
        visible: boolean;
      }>;
      const visibilityMap = new Map(
        parsedVisibility.map(({ field, visible }) => [field, visible]),
      );
      restoredColumns = restoredColumns.map((column) =>
        visibilityMap.has(column.field)
          ? { ...column, visible: visibilityMap.get(column.field) ?? column.visible }
          : column,
      );
    }
  } catch {
    // Ignore invalid saved visibility and fall back to defaults.
  }

  try {
    const savedOrder = window.localStorage.getItem(
      getExpenseTableColumnOrderKey(entityKey),
    );
    if (savedOrder) {
      const parsedOrder = JSON.parse(savedOrder) as string[];
      const columnMap = new Map(
        restoredColumns.map((column) => [column.field, column]),
      );
      const orderedColumns = parsedOrder
        .map((field) => columnMap.get(field))
        .filter((column): column is CommonColumnConfig => Boolean(column));
      const missingColumns = restoredColumns.filter(
        (column) => !parsedOrder.includes(column.field),
      );
      restoredColumns = [...orderedColumns, ...missingColumns];
    }
  } catch {
    // Ignore invalid saved order and fall back to defaults.
  }

  return restoredColumns;
};

const projectExpenseColumnState = (
  columns: CommonColumnConfig[],
): ExpenseColumnState[] =>
  columns.map(({ field, visible, pinned }) => ({
    field,
    visible,
    pinned,
  }));

const resolveExpenseColumns = (
  baseColumns: CommonColumnConfig[],
  storedColumns: ExpenseColumnState[],
  isMobile: boolean,
): CommonColumnConfig[] => {
  const baseColumnMap = new Map(
    baseColumns.map((column) => [column.field, column]),
  );
  const mergedColumns: CommonColumnConfig[] = [];

  storedColumns.forEach((storedColumn) => {
    const baseColumn = baseColumnMap.get(storedColumn.field);
    if (!baseColumn) return;

    mergedColumns.push({
      ...baseColumn,
      visible: storedColumn.visible ?? baseColumn.visible,
      pinned: isMobile ? undefined : (storedColumn.pinned ?? baseColumn.pinned),
    });
    baseColumnMap.delete(storedColumn.field);
  });

  baseColumnMap.forEach((baseColumn) => {
    mergedColumns.push({
      ...baseColumn,
      pinned: isMobile ? undefined : baseColumn.pinned,
    });
  });

  return mergedColumns;
};

const getInitialExpenseHistoryView = (): "list" | "card" => {
  if (typeof window === "undefined") {
    return "list";
  }

  return window.innerWidth < 768 ? "card" : "list";
};

const ExpenseHistoryPage: React.FC<ExpenseHistoryPageProps> = ({
  expenses,
  isLoading,
  isRefreshing = false,
  filters,
  onFiltersChange,
  onBackToCreate,
  canCreateExpense = true,
  canDeleteExpense = false,
  onSelectExpense,
  onEditExpense,
  onDeleteExpense,
  canEditExpense,
  canDeleteExpenseRow,
  total: externalTotal,
  totalPages: externalTotalPages,
  page: externalPage,
  pageSize: externalPageSize,
  onPageChange: externalOnPageChange,
}) => {
  const [showColumnPanel, setShowColumnPanel] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [view, setView] = useState<"list" | "card">(
    getInitialExpenseHistoryView,
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deleteDialogProps, setDeleteDialogProps] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ open: false, title: "", message: "", onConfirm: () => {} });
  const { width: windowWidth } = useWindowSize();
  const { gridTheme } = useGridTheme();

  const [userFilterOptions, setUserFilterOptions] = useState<FilterFieldOption[]>([
    { value: "", label: "All Users" },
  ]);
  const isMobile = windowWidth < 768;

  // ── Pagination state (used when parent does not supply server-side pagination) ──
  const [internalPage, setInternalPage] = useState(1);
  const [internalPageSize, setInternalPageSize] = useState(10);

  const page = externalPage ?? internalPage;
  const pageSize = externalPageSize ?? internalPageSize;
  const total = externalTotal ?? expenses.length;
  const totalPages = externalTotalPages ?? Math.max(1, Math.ceil(total / pageSize));

  const handlePageChange = (newPage: number, newPageSize: number) => {
    if (externalOnPageChange) {
      externalOnPageChange(newPage, newPageSize);
    } else {
      setInternalPage(newPage);
      setInternalPageSize(newPageSize);
    }
  };

  // Client-side pagination slice — only used when no server pagination is provided
  const paginatedExpenses = useMemo(() => {
    if (externalOnPageChange) return expenses;
    const start = (internalPage - 1) * internalPageSize;
    return expenses.slice(start, start + internalPageSize);
  }, [expenses, externalOnPageChange, internalPage, internalPageSize]);

  const filterPanelRef = useRef<{ openPanel: () => void } | null>(null);
  const { data: projects = [] } = useProjectsQuery();
  const { mutate: bulkDeleteExpenses, isPending: isDeleting } = useBulkDeleteExpensesMutation();

  useEffect(() => {
    window.localStorage.setItem(EXPENSE_HISTORY_VIEW_STORAGE_KEY, view);
  }, [view]);

  useEffect(() => {
    const close = () => setMobileMenuOpen(false);
    if (!mobileMenuOpen) return;
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [mobileMenuOpen]);

  // ── Bulk delete handler ──
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      appToast.info("Select at least one expense to delete");
      return;
    }
    setDeleteDialogProps({
      open: true,
      title: "Delete Expenses",
      message: `Are you sure you want to delete ${selectedIds.length} expense${selectedIds.length > 1 ? "s" : ""}? This action cannot be undone.`,
      onConfirm: () => {
        bulkDeleteExpenses(
          { ids: selectedIds },
          {
            onSuccess: () => {
              setSelectedIds([]);
              appToast.success(
                `Deleted ${selectedIds.length} expense${selectedIds.length > 1 ? "s" : ""}`,
              );
            },
            onError: (error: unknown) => {
              appToast.error(formatErrorMessage(error));
            },
          },
        );
      },
    });
  };

  const mergeUserOptions = useCallback((users: User[]) => {
    setUserFilterOptions((currentOptions) => {
      const mergedOptions = [...currentOptions];
      users.forEach((user) => {
        const label = user.fullName || user.email;
        const nextOption = { value: label, label };
        if (!mergedOptions.some((option) => option.value === nextOption.value)) {
          mergedOptions.push(nextOption);
        }
      });
      return mergedOptions;
    });
  }, []);

  const loadUserOptions = useCallback(
    async (inputValue: string) => {
      const { data } = await api.get<GetUsersResponse>(userEndpoints.GET_USER_LIST, {
        params: { page: 1, limit: 100, search: inputValue.trim() || undefined },
      });
      const users = data.data ?? [];
      mergeUserOptions(users);
      return users.map((user) => {
        const label = user.fullName || user.email;
        return { value: label, label };
      });
    },
    [mergeUserOptions],
  );

  const projectFilterOptions = useMemo<FilterFieldOption[]>(
    () => [
      { value: "", label: "All Projects" },
      ...projects.map((project) => ({ value: project.name, label: project.name })),
    ],
    [projects],
  );

  const loadProjectOptions = useCallback(
    async (inputValue: string) => filterExpenseOptions(projectFilterOptions, inputValue),
    [projectFilterOptions],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    const storageKey = `${EXPENSE_HISTORY_TABLE_ENTITY_KEY}TableFilters_saved`;
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return;

    let cancelled = false;

    const migrateSavedFilterLabels = async () => {
      try {
        const parsed = JSON.parse(saved) as Array<{ name: string; filters?: FilterValues }>;
        const hasUserIds = parsed.some((savedFilter) =>
          ["created_by", "updated_by", "approved_by"].some((key) => {
            const value = savedFilter.filters?.[key];
            return Boolean(value && /^[0-9a-f-]{36}$/i.test(value));
          }),
        );
        const users = hasUserIds
          ? (await api.get<GetUsersResponse>(userEndpoints.GET_USER_LIST, {
              params: { page: 1, limit: 100 },
            })).data.data ?? []
          : [];
        if (cancelled) return;

        let changed = false;
        const nextSaved = parsed.map((savedFilter) => {
          const nextFilters = { ...(savedFilter.filters ?? {}) };
          const projectLabel = projects.find((project) => project.id === nextFilters.project_id)?.name;
          if (projectLabel) {
            nextFilters.project_id = projectLabel;
            changed = true;
          }

          (["created_by", "updated_by", "approved_by"] as const).forEach((key) => {
            const userLabel = users.find((user) => user.id === nextFilters[key]);
            const label = userLabel?.fullName?.trim() || userLabel?.email;
            if (label) {
              nextFilters[key] = label;
              changed = true;
            }
          });

          return { ...savedFilter, filters: nextFilters };
        });

        if (changed) {
          window.localStorage.setItem(storageKey, JSON.stringify(nextSaved));
        }
      } catch {
        // Ignore invalid saved filter payloads.
      }
    };

    migrateSavedFilterLabels();

    return () => {
      cancelled = true;
    };
  }, [projects]);

  const loadStatusOptions = useCallback(
    async (inputValue: string) => filterExpenseOptions(EXPENSE_STATUS_FILTER_OPTIONS, inputValue),
    [],
  );

  const loadItemStatusOptions = useCallback(
    async (inputValue: string) => filterExpenseOptions(EXPENSE_ITEM_STATUS_FILTER_OPTIONS, inputValue),
    [],
  );

  const loadItemCategoryOptions = useCallback(
    async (inputValue: string) => filterExpenseOptions(EXPENSE_ITEM_CATEGORY_FILTER_OPTIONS, inputValue),
    [],
  );

  const loadTableTypeOptions = useCallback(
    async (inputValue: string) => filterExpenseOptions(EXPENSE_TABLE_TYPE_FILTER_OPTIONS, inputValue),
    [],
  );

  const loadBooleanOptions = useCallback(
    async (inputValue: string) => filterExpenseOptions(EXPENSE_BOOLEAN_FILTER_OPTIONS, inputValue),
    [],
  );

  const loadSortByOptions = useCallback(
    async (inputValue: string) => filterExpenseOptions(EXPENSE_SORT_BY_FILTER_OPTIONS, inputValue),
    [],
  );

  const loadSortOrderOptions = useCallback(
    async (inputValue: string) => filterExpenseOptions(EXPENSE_SORT_ORDER_FILTER_OPTIONS, inputValue),
    [],
  );

  const filterFields = useMemo<FilterFieldConfig[]>(
    () => [
      {
        key: "project_id",
        label: "Project",
        type: "select",
        options: projectFilterOptions,
        placeholder: "Search project...",
        asyncLoadOptions: loadProjectOptions,
      },
      { key: "start_date", label: "Start Date", type: "date" },
      { key: "end_date", label: "End Date", type: "date" },
      { key: "submitted_start_date", label: "Submitted From", type: "date" },
      { key: "submitted_end_date", label: "Submitted To", type: "date" },
      { key: "approved_start_date", label: "Approved From", type: "date" },
      { key: "approved_end_date", label: "Approved To", type: "date" },
      { key: "updated_start_date", label: "Updated From", type: "date" },
      { key: "updated_end_date", label: "Updated To", type: "date" },
      {
        key: "created_by",
        label: "Created By",
        type: "select",
        options: userFilterOptions,
        placeholder: "Select users...",
        asyncLoadOptions: loadUserOptions,
      },
      {
        key: "updated_by",
        label: "Updated By",
        type: "select",
        options: userFilterOptions,
        placeholder: "Select users...",
        asyncLoadOptions: loadUserOptions,
      },
      {
        key: "approved_by",
        label: "Approved By",
        type: "select",
        options: userFilterOptions,
        placeholder: "Select users...",
        asyncLoadOptions: loadUserOptions,
      },
      {
        key: "status",
        label: "Status",
        type: "select",
        options: EXPENSE_STATUS_FILTER_OPTIONS,
        placeholder: "Select status...",
        asyncLoadOptions: loadStatusOptions,
      },
      {
        key: "item_status",
        label: "Item Status",
        type: "select",
        options: EXPENSE_ITEM_STATUS_FILTER_OPTIONS,
        placeholder: "Select item status...",
        asyncLoadOptions: loadItemStatusOptions,
      },
      {
        key: "item_category",
        label: "Item Category",
        type: "select",
        options: EXPENSE_ITEM_CATEGORY_FILTER_OPTIONS,
        placeholder: "Select category...",
        asyncLoadOptions: loadItemCategoryOptions,
      },
      {
        key: "table_type",
        label: "Table Type",
        type: "select",
        options: EXPENSE_TABLE_TYPE_FILTER_OPTIONS,
        placeholder: "Select table...",
        asyncLoadOptions: loadTableTypeOptions,
      },
      { key: "so_code", label: "SO Code", type: "text" },
      { key: "location", label: "Location", type: "text" },
      {
        key: "has_pending_items",
        label: "Pending Items",
        type: "select",
        options: EXPENSE_BOOLEAN_FILTER_OPTIONS,
        placeholder: "Select pending state...",
        asyncLoadOptions: loadBooleanOptions,
      },
      {
        key: "has_rejected_items",
        label: "Rejected Items",
        type: "select",
        options: EXPENSE_BOOLEAN_FILTER_OPTIONS,
        placeholder: "Select rejected state...",
        asyncLoadOptions: loadBooleanOptions,
      },
      { key: "min_total_amount", label: "Min Total", type: "number" },
      { key: "max_total_amount", label: "Max Total", type: "number" },
      { key: "min_approved_amount", label: "Min Approved", type: "number" },
      { key: "max_approved_amount", label: "Max Approved", type: "number" },
      { key: "min_item_amount", label: "Min Item Amount", type: "number" },
      { key: "max_item_amount", label: "Max Item Amount", type: "number" },
      {
        key: "sortBy",
        label: "Sort By",
        type: "select",
        options: EXPENSE_SORT_BY_FILTER_OPTIONS,
        placeholder: "Select sort field...",
        asyncLoadOptions: loadSortByOptions,
      },
      {
        key: "sortOrder",
        label: "Sort Order",
        type: "select",
        options: EXPENSE_SORT_ORDER_FILTER_OPTIONS,
        placeholder: "Select sort order...",
        asyncLoadOptions: loadSortOrderOptions,
      },
    ],
    [
      loadBooleanOptions,
      loadItemCategoryOptions,
      loadItemStatusOptions,
      loadProjectOptions,
      loadSortByOptions,
      loadSortOrderOptions,
      loadStatusOptions,
      loadTableTypeOptions,
      loadUserOptions,
      projectFilterOptions,
      userFilterOptions,
    ],
  );

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => !NON_ACTIVE_FILTER_KEYS.has(key) && Boolean(value),
  ).length;
  const shouldShowInitialSkeleton = isLoading && expenses.length === 0;

  const defaultColumns = useMemo<CommonColumnConfig[]>(
    () => [
      {
        field: "so_code",
        headerName: "SO Code",
        visible: true,
        minWidth: 170,
        pinned: isMobile ? undefined : "left",
        disableRowClick: true,
        cellRenderer: (params: { data: Expense }) => (
          <ExpenseCodeCell data={params.data} onOpen={onSelectExpense} />
        ),
      },
      {
        field: "created_by_name",
        headerName: "Created By",
        visible: true,
        minWidth: 150,
        cellRenderer: (params: { data: Expense }) => (
          <ExpenseCreatorCell data={params.data} />
        ),
      },
      {
        field: "status",
        headerName: "Status",
        visible: true,
        minWidth: 135,
        filterValueGetter: (params: { data: Expense }) => deriveExpenseStatus(params.data),
        filterParams: {
          defaultOption: "equals",
          filterOptions: ["equals"],
          textFormatter: (value: unknown) => String(value ?? "").trim().toLowerCase(),
        },
        cellRenderer: (params: { data: Expense }) => (
          <StatusCell expense={params.data} />
        ),
      },
      {
        field: "total_amount",
        headerName: "Claimed Amount",
        visible: true,
        minWidth: 145,
        cellRenderer: (params: { value: number | null }) => (
          <AmountCell value={params.value} />
        ),
      },
      {
        field: "total_approved_amount",
        headerName: "Approved Amount",
        visible: true,
        minWidth: 145,
        cellRenderer: (params: { value: number | null }) => (
          <AmountCell value={params.value} />
        ),
      },
      {
        field: "items",
        headerName: "Items",
        visible: true,
        minWidth: 90,
        cellRenderer: (params: { data: Expense }) => (
          <CountCell value={params.data.items?.length} />
        ),
      },
      {
        field: "submitted_at",
        headerName: "Submitted On",
        visible: true,
        minWidth: 125,
        cellRenderer: (params: { value: string | null }) => (
          <DateCell value={params.value} />
        ),
      },
      {
        field: "updated_at",
        headerName: "Updated On",
        visible: true,
        minWidth: 125,
        cellRenderer: (params: { value: string | null }) => (
          <DateCell value={params.value} />
        ),
      },
      {
        field: "actions",
        headerName: "Actions",
        visible: true,
        minWidth: 100,
        pinned: "right",
        disableRowClick: true,
        cellRenderer: (params: { data: Expense }) => (
          <ActionsCell
            expense={params.data}
            onEditExpense={onEditExpense}
            onDeleteExpense={onDeleteExpense}
            canEditExpense={canEditExpense}
            canDeleteExpense={canDeleteExpenseRow}
          />
        ),
      },
    ],
    [canDeleteExpenseRow, canEditExpense, isMobile, onDeleteExpense, onEditExpense, onSelectExpense],
  );

  const [storedColumns, setStoredColumns] = useState<ExpenseColumnState[]>(() =>
    projectExpenseColumnState(
      restoreExpenseColumns(defaultColumns, EXPENSE_HISTORY_TABLE_ENTITY_KEY),
    ),
  );

  const columns = useMemo(
    () => resolveExpenseColumns(defaultColumns, storedColumns, isMobile),
    [defaultColumns, storedColumns, isMobile],
  );

  const handleColumnsChange = useCallback((nextColumns: CommonColumnConfig[]) => {
    setStoredColumns(projectExpenseColumnState(nextColumns));

    if (typeof window === "undefined") return;

    window.localStorage.setItem(
      getExpenseTableColumnsKey(EXPENSE_HISTORY_TABLE_ENTITY_KEY),
      JSON.stringify(
        nextColumns.map(({ field, visible }) => ({
          field,
          visible,
        })),
      ),
    );
    window.localStorage.setItem(
      getExpenseTableColumnOrderKey(EXPENSE_HISTORY_TABLE_ENTITY_KEY),
      JSON.stringify(nextColumns.map((column) => column.field)),
    );
  }, []);

  const resetColumns = useCallback(() => {
    setStoredColumns(projectExpenseColumnState(defaultColumns));

    if (typeof window === "undefined") return;

    window.localStorage.removeItem(
      getExpenseTableColumnsKey(EXPENSE_HISTORY_TABLE_ENTITY_KEY),
    );
    window.localStorage.removeItem(
      getExpenseTableColumnOrderKey(EXPENSE_HISTORY_TABLE_ENTITY_KEY),
    );
    window.localStorage.removeItem(
      getExpenseTableColumnWidthKey(EXPENSE_HISTORY_TABLE_ENTITY_KEY),
    );
  }, [defaultColumns]);

  const viewTabs = useMemo(
    () => [
      { key: "list" as const, label: "", icon: <List className="h-4 w-4" /> },
      { key: "card" as const, label: "", icon: <LayoutGrid className="h-4 w-4" /> },
    ],
    [],
  );

  if (shouldShowInitialSkeleton) return <ExpenseSkeleton />;

  return (
    <div className="flex h-full max-h-full min-h-0 w-full flex-col overflow-hidden text-neutral-900 outline-none dark:text-neutral-100">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">

          {/* ── Toolbar ── */}
          <div className="mb-1  ">

            {/* Desktop */}
            <div className="hidden gap-4 py-1 md:flex md:items-center md:justify-between">
              <div className="flex min-w-0 max-w-md flex-1 items-center gap-3">
                <Input
                  placeholder="Search expenses..."
                  value={filters.search ?? ""}
                  onChange={(event) =>
                    onFiltersChange({ ...filters, search: event.target.value })
                  }
                  startIcon={<Search className="h-4 w-4" />}
                  className="h-10 rounded-xl"
                />
                {isRefreshing ? (
                  <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-dark-500">
                    <Spinner size={1} />
                    <span>Updating...</span>
                  </div>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                 <Button
                  variant="primary"
                  size="sm"
                  onClick={onBackToCreate}
                  disabled={!canCreateExpense}
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden lg:inline">Add Expense</span>
                </Button>
               
                <Button
                  variant="outline"
                  onClick={() => filterPanelRef.current?.openPanel()}
                >
                  <FilterIcon className="h-4 w-4" />
                  <span className="hidden lg:inline">Filters</span>
                  {activeFilterCount > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </Button>
                {view === "list" ? (
                  <Button
                    variant="outline"
                    onClick={() => setShowColumnPanel(true)}
                  >
                    <Columns2 className="h-4 w-4" />
                    <span className="hidden lg:inline">Columns</span>
                  </Button>
                ) : null}
                 {canDeleteExpense && selectedIds.length > 0 ? (
                  <Button
                    variant="danger"
                    onClick={handleBulkDelete}
                    disabled={isDeleting}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="hidden lg:inline">
                      Delete 
                    </span>
                  </Button>
                ) : null}
                <ModuleViewToggle
                  options={viewTabs}
                  value={view}
                  onChange={setView}
                />
               
              </div>
            </div>

            {/* Mobile */}
            <div className="flex flex-col gap-2.5 md:hidden">
              <Input
                placeholder="Search expenses..."
                value={filters.search ?? ""}
                onChange={(event) =>
                  onFiltersChange({ ...filters, search: event.target.value })
                }
                startIcon={<Search className="h-4 w-4" />}
                className="h-10 rounded-xl"
              />
              {isRefreshing ? (
                <div className="flex items-center gap-2 px-1 text-xs font-medium text-neutral-500 dark:text-neutral-dark-500">
                  <Spinner size={0.9} />
                  <span>Updating...</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-2">
                <ModuleViewToggle
                  options={viewTabs}
                  value={view}
                  onChange={setView}
                />
                <div className="relative">
                  <button
                    type="button"
                    className="card inline-flex h-10 w-10 items-center justify-center rounded-xl p-0"
                    aria-haspopup="menu"
                    aria-expanded={mobileMenuOpen}
                    onClick={() => setMobileMenuOpen((previous) => !previous)}
                    title="Expense options"
                  >
                    <MoreVertical className="h-5 w-5 text-neutral-700 dark:text-neutral-dark-900" />
                  </button>
                  {mobileMenuOpen ? (
                    <div
                      className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(92vw,240px)] rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
                      role="menu"
                    >
                      {canCreateExpense ? (
                        <button
                          type="button"
                          role="menuitem"
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                          onClick={() => {
                            onBackToCreate();
                            setMobileMenuOpen(false);
                          }}
                        >
                          <Plus className="h-4 w-4" />
                          <span>Add Expense</span>
                        </button>
                      ) : null}
                      <button
                        type="button"
                        role="menuitem"
                        className="relative flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                        onClick={() => {
                          filterPanelRef.current?.openPanel();
                          setMobileMenuOpen(false);
                        }}
                      >
                        <SlidersHorizontal className="h-4 w-4" />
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
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                          onClick={() => {
                            setShowColumnPanel(true);
                            setMobileMenuOpen(false);
                          }}
                        >
                          <Columns2 className="h-4 w-4" />
                          <span>Columns</span>
                        </button>
                      ) : null}
                      {canDeleteExpense && selectedIds.length > 0 ? (
                        <button
                          type="button"
                          role="menuitem"
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                          onClick={() => {
                            handleBulkDelete();
                            setMobileMenuOpen(false);
                          }}
                          disabled={isDeleting}
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>Delete ({selectedIds.length})</span>
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className={`flex min-h-0 flex-1 flex-col overflow-hidden p-1 ${gridTheme}`}>
            <CommonDataView
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
              data={paginatedExpenses}
              loading={shouldShowInitialSkeleton}
              entityKey={EXPENSE_HISTORY_TABLE_ENTITY_KEY}
              entityLabel="Expense"
              columns={columns}
              defaultColumns={defaultColumns}
              selectedView={view === "list" ? "table" : "cards"}
              page={page}
              pageSize={pageSize}
              total={total}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              getRowId={(row: Expense) => row.id}
              filterFields={filterFields}
              filters={filters}
              onFiltersChange={onFiltersChange}
              onApplyFilters={() => {
                if (externalOnPageChange) {
                  externalOnPageChange(1, pageSize);
                } else {
                  setInternalPage(1);
                }
              }}
              onClearFilters={() => {
                onFiltersChange(EMPTY_FILTERS);
                if (externalOnPageChange) {
                  externalOnPageChange(1, pageSize);
                } else {
                  setInternalPage(1);
                }
              }}
              filterPanelRef={filterPanelRef}
              onColumnsChange={handleColumnsChange}
              onResetColumns={resetColumns}
              onSelectionChanged={(ids: string[]) => setSelectedIds(ids)}
            />
          </div>
        {/* ── Table ── */}
        </div>

      {/* ── Column Selector Panel ── */}
      <CommonColumnSelectorPanel
        open={showColumnPanel}
        onClose={() => setShowColumnPanel(false)}
        columns={columns}
        onColumnsChange={handleColumnsChange}
        onResetColumns={resetColumns}
        title="Expense Columns"
        entityKey={EXPENSE_HISTORY_TABLE_ENTITY_KEY}
        defaultColumns={defaultColumns}
      />

      {/* ── Bulk Delete Confirmation ── */}
      <ConfirmationDialog
        open={deleteDialogProps.open}
        onClose={() => setDeleteDialogProps((prev) => ({ ...prev, open: false }))}
        onConfirm={() => {
          deleteDialogProps.onConfirm();
          setDeleteDialogProps((prev) => ({ ...prev, open: false }));
        }}
        title={deleteDialogProps.title}
        message={deleteDialogProps.message}
        confirmText="Delete"
        type="danger"
      />
    </div>
  );
};

export default ExpenseHistoryPage;
