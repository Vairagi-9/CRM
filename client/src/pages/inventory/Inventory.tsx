/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState, useEffect, useRef, type ReactNode } from "react";
import { useInventoryViewViewportSync } from "@/hooks/useViewportPrimaryViewSync";
import { useWindowSize } from "usehooks-ts";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  List,
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  Layers,
  AlertCircle,
  IndianRupee,
  TrendingUp,
  BarChart2,
  SlidersHorizontal,
  ArrowRightLeft,
  Wrench,
  Boxes,
  FilterIcon,
  LayoutGrid,
  Columns2,
} from "lucide-react";

import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Tabs from "@/components/common/Tabs";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import AddInventoryModal from "@/components/form/inventory/AddInventoryModal";
import EditInventoryModal from "@/components/form/inventory/EditInventoryModal";
import CommonTable, {
  type CommonColumnConfig,
} from "@/components/core/table/CommonTable";
import CommonFilterPanel, {
  type FilterValues,
  TODAY_INPUT_DATE,
} from "@/components/core/table/CommonFilterPanel";
import AddInventoryMovementModal from "@/pages/inventory/AddInventoryMovementModal";
import InventoryChart from "@/pages/inventory/InventoryChart";
import InventorySkeleton from "@/pages/inventory/InventorySkeleton";
import { api } from "@/services/api";

import {
  useGetInventoryQuery,
  useCreateInventoryItemMutation,
  useCreateInventoryMovementMutation,
  useUpdateInventoryItemMutation,
  useDeleteInventoryItemsMutation,
  type InventoryListQueryParams,
} from "@/services/operations/inventoryAPI";
import { useGetUsersQuery } from "@/services/operations/userAPI";
import type {
  InventoryItem,
  CreateInventoryItemInput,
  UpdateInventoryItemInput,
} from "@/types";
import type { UserResponse } from "@/types/user";

import {
  setFilters,
  setViewMode,
  setSelectedItems,
  clearSelection,
} from "@/store/inventorySlice";

import type { RootState } from "@/store";

// ── Constants ─────────────────────────────────────────────────────────────────

const VIEW_TABS = [
  { key: "list", label: "", icon: <List size={15} /> },
  { key: "cards", label: "", icon: <LayoutGrid size={15} /> },
];

const INVENTORY_CATEGORY_OPTIONS = [
  "ENCLOSURE",
  "ELECTRONICS",
  "SWITCH GEAR",
  "WIRES",
  "LUGS",
  "STRIP & SCREW",
  "485",
  "232",
  "WIFI",
  "OTHERS",
] as const;

const DEFAULT_INVENTORY_FILTERS: FilterValues = {
  category: "",
  stock: "",
  min_stock: "",
  max_stock: "",
  min_price: "",
  max_price: "",
  created_by: "",
  updated_by: "",
  created_from: "",
  created_to: "",
  updated_from: "",
  updated_to: "",
  sortBy: "",
  sortOrder: "desc",
};
const INVENTORY_VIEW_STORAGE_KEY = "inventory-view-preference";

const CAT_COLOR: Record<string, { dot: string; badge: string }> = {
  ENCLOSURE: {
    dot: "bg-blue-500",
    badge:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800",
  },
  ELECTRONICS: {
    dot: "bg-orange-500",
    badge:
      "bg-orange-50 text-orange-700 border-orange-200 dark:!bg-neutral-900 dark:text-orange-400 dark:border-orange-800",
  },
  "SWITCH GEAR": {
    dot: "bg-violet-500",
    badge:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-400 dark:border-violet-800",
  },
  WIRES: {
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800",
  },
  LUGS: {
    dot: "bg-amber-500",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800",
  },
  "STRIP & SCREW": {
    dot: "bg-rose-500",
    badge:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800",
  },
  OTHERS: {
    dot: "bg-slate-500",
    badge:
      "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900/20 dark:text-slate-400 dark:border-slate-800",
  },
  "485": {
    dot: "bg-cyan-500",
    badge:
      "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-400 dark:border-cyan-800",
  },
  "232": {
    dot: "bg-fuchsia-500",
    badge:
      "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-900/20 dark:text-fuchsia-400 dark:border-fuchsia-800",
  },
  WIFI: {
    dot: "bg-teal-500",
    badge:
      "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/20 dark:text-teal-400 dark:border-teal-800",
  },
};

type InventoryStatCard = {
  label: string;
  value: string;
  sub: string;
  icon: ReactNode;
  iconBg: string;
  iconColor: string;
  accent: string;
};

function formatStatQuantity(value: number) {
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function toNumericValue(value: unknown) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function stockLabel(stock: number) {
  if (stock === 0) return "Out of Stock";
  if (stock < 50) return "Low Stock";
  return "In Stock";
}
function catBadge(cat: string) {
  return (
    CAT_COLOR[cat]?.badge ??
    "bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-neutral-900 dark:text-neutral-dark-900 dark:border-neutral-dark-300"
  );
}

function getStockQueryParams(stock: string) {
  switch (stock) {
    case "in":
      return { min_stock: 50 };
    case "low":
      return { min_stock: 1, max_stock: 49 };
    case "out":
      return { max_stock: 0 };
    default:
      return {};
  }
}

function hasCustomStockRange(filters: FilterValues) {
  return Boolean(
    String(filters.min_stock ?? "").trim() ||
    String(filters.max_stock ?? "").trim(),
  );
}

function countActiveInventoryFilters(filters: FilterValues) {
  return Object.values(filters).filter(
    (value) => String(value ?? "").trim() !== "",
  ).length;
}

const clickableCellClassName =
  "max-w-full truncate text-left text-[13px] font-semibold text-brand-600 decoration-brand-500 decoration-2 underline-offset-4 transition-colors hover:text-brand-700 hover:underline dark:text-brand-400 dark:hover:text-brand-300";

// ── ImageSlot ────────────────────────────────────────────────────────────────

function ImageSlot({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <Package
        size={36}
        className="text-neutral-300 dark:text-neutral-dark-400"
      />
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className="max-h-36 max-w-[80%] object-contain transition-transform duration-300 group-hover:scale-105"
      onError={() => setFailed(true)}
    />
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Inventory() {
  const { width = 0 } = useWindowSize();
  const isMobile = width > 0 && width < 768;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { theme, permissions: authPermissions } = useSelector(
    (state: RootState) => state.auth,
  );
  const { viewMode } = useSelector((state: RootState) => state.inventory);

  const hasPerm = (p: string) =>
    (authPermissions ?? []).includes("*") ||
    (authPermissions ?? []).includes(p);
  const canCreate = hasPerm("inventory:create");
  const canUpdate = hasPerm("inventory:update");
  const canDelete = hasPerm("inventory:delete");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showMovementAdd, setShowMovementAdd] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [deleteIds, setDeleteIds] = useState<string[]>([]);
  const [showFilter, setShowFilter] = useState(false);
  const [panelFilters, setPanelFilters] = useState<FilterValues>(
    DEFAULT_INVENTORY_FILTERS,
  );
  const [appliedFilters, setAppliedFilters] = useState<FilterValues>(
    DEFAULT_INVENTORY_FILTERS,
  );
  const columnPanelRef = useRef<{ openPanel: () => void }>(null);
  const pendingFiltersRef = useRef<FilterValues>(DEFAULT_INVENTORY_FILTERS);
  const [resolvedUserNames, setResolvedUserNames] = useState<
    Record<string, string>
  >({});

  useInventoryViewViewportSync(dispatch);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(INVENTORY_VIEW_STORAGE_KEY, viewMode);
  }, [viewMode]);

  // Debounce search → API call
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // Reset page when filters change
  // (page reset is done inline where setAppliedFilters is called)

  const inventoryQueryParams = useMemo(
    () => ({
      page,
      limit: pageSize,
      ...(debouncedSearch && { search: debouncedSearch }),
      ...(appliedFilters.category && { category: appliedFilters.category }),
      ...(appliedFilters.min_stock && {
        min_stock: Number(appliedFilters.min_stock),
      }),
      ...(appliedFilters.max_stock && {
        max_stock: Number(appliedFilters.max_stock),
      }),
      ...(appliedFilters.min_price && {
        min_price: Number(appliedFilters.min_price),
      }),
      ...(appliedFilters.max_price && {
        max_price: Number(appliedFilters.max_price),
      }),
      ...(appliedFilters.created_by && {
        created_by: appliedFilters.created_by,
      }),
      ...(appliedFilters.updated_by && {
        updated_by: appliedFilters.updated_by,
      }),
      ...(appliedFilters.created_from && {
        created_from: appliedFilters.created_from,
      }),
      ...(appliedFilters.created_to && {
        created_to: appliedFilters.created_to,
      }),
      ...(appliedFilters.updated_from && {
        updated_from: appliedFilters.updated_from,
      }),
      ...(appliedFilters.updated_to && {
        updated_to: appliedFilters.updated_to,
      }),
      ...(appliedFilters.sortBy && {
        sortBy: appliedFilters.sortBy as InventoryListQueryParams["sortBy"],
      }),
      ...(appliedFilters.sortOrder && {
        sortOrder:
          appliedFilters.sortOrder as InventoryListQueryParams["sortOrder"],
      }),
      ...(!hasCustomStockRange(appliedFilters)
        ? getStockQueryParams(appliedFilters.stock ?? "")
        : {}),
    }),
    [page, pageSize, debouncedSearch, appliedFilters],
  );

  const {
    data: inventoryData,
    isLoading,
    error,
    refetch,
  } = useGetInventoryQuery(inventoryQueryParams);
  const createMutation = useCreateInventoryItemMutation();
  const createMovementMutation = useCreateInventoryMovementMutation();
  const updateMutation = useUpdateInventoryItemMutation();
  const deleteMutation = useDeleteInventoryItemsMutation();
  const { data: usersResponse } = useGetUsersQuery({ page: 1, limit: 100 });

  const items = useMemo<InventoryItem[]>(
    () => inventoryData?.data ?? [],
    [inventoryData?.data],
  );
  const usersById = useMemo(() => {
    const users = usersResponse?.data ?? [];
    return {
      ...users.reduce<Record<string, string>>((acc, user) => {
        if (!user?.id) return acc;
        acc[user.id] = user.fullName?.trim() || user.email || "User";
        return acc;
      }, {}),
      ...resolvedUserNames,
    };
  }, [resolvedUserNames, usersResponse?.data]);

  useEffect(() => {
    const missingUserIds = Array.from(
      new Set(
        items
          .flatMap((item) => [item.created_by, item.updated_by])
          .filter((userId): userId is string => Boolean(userId))
          .filter((userId) => !usersById[userId]),
      ),
    );

    if (missingUserIds.length === 0) {
      return;
    }

    let cancelled = false;

    const fetchMissingUsers = async () => {
      const resolvedEntries = await Promise.all(
        missingUserIds.map(async (userId) => {
          try {
            const { data } = await api.get<UserResponse>(`/users/${userId}`);
            const user = data?.data;
            return [userId, user?.fullName?.trim() || user?.email || "User"] as const;
          } catch {
            return [userId, "User"] as const;
          }
        }),
      );

      if (cancelled) return;

      setResolvedUserNames((previous) => ({
        ...previous,
        ...Object.fromEntries(resolvedEntries),
      }));
    };

    void fetchMissingUsers();

    return () => {
      cancelled = true;
    };
  }, [items, usersById]);
  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set(
          [
            ...INVENTORY_CATEGORY_OPTIONS,
            ...items.map((item) => item.category?.trim()),
          ].filter((value): value is string => Boolean(value)),
        ),
      ),
    [items],
  );
  const pagination = inventoryData?.meta?.pagination;
  const activeFilterCount = countActiveInventoryFilters(appliedFilters);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const stats = useMemo<InventoryStatCard[]>(() => {
    const totalValue = items.reduce(
      (s, i) => s + toNumericValue(i.price) * toNumericValue(i.stock),
      0,
    );
    const totalStock = items.reduce((s, i) => s + toNumericValue(i.stock), 0);
    const lowStock = items.filter(
      (i) => toNumericValue(i.stock) > 0 && toNumericValue(i.stock) < 50,
    ).length;
    const outStock = items.filter((i) => toNumericValue(i.stock) === 0).length;
    return [
      {
        label: "Total Value",
        value: `₹${(totalValue / 100000).toFixed(2)}L`,
        sub: `${items.length} products`,
        icon: <IndianRupee size={18} />,
        iconBg: "bg-orange-100 dark:bg-orange-900/30",
        iconColor: "text-orange-600 dark:text-orange-400",
        accent: "bg-orange-50/60 dark:bg-neutral-900",
      },
      {
        label: "Total Stock",
        value: formatStatQuantity(totalStock),
        sub: "units across all categories",
        icon: <Layers size={18} />,
        iconBg: "bg-orange-50 dark:bg-orange-900/20",
        iconColor: "text-orange-500 dark:text-orange-400",
        accent: "bg-white dark:bg-neutral-900",
      },
      {
        label: "Low Stock",
        value: lowStock.toString(),
        sub: `${outStock} out of stock`,
        icon: <TrendingUp size={18} />,
        iconBg: "bg-red-50 dark:bg-red-900/20",
        iconColor: "text-red-500 dark:text-red-400",
        accent: "bg-red-50/60 dark:bg-neutral-900",
      },
      {
        label: "Categories",
        value: String(new Set(items.map((i) => i.category)).size),
        sub: "distinct product types",
        icon: <BarChart2 size={18} />,
        iconBg: "bg-neutral-100 dark:bg-neutral-dark-300",
        iconColor: "text-neutral-600 dark:text-neutral-dark-800",
        accent: "bg-white dark:bg-neutral-900",
      },
    ];
  }, [items]);

  // ── Breakdown ──────────────────────────────────────────────────────────────
  const breakdown = useMemo(() => {
    const cat: Record<string, { count: number; value: number }> = {};
    items.forEach((item) => {
      if (!cat[item.category]) cat[item.category] = { count: 0, value: 0 };
      cat[item.category].count += toNumericValue(item.stock);
      cat[item.category].value +=
        toNumericValue(item.price) * toNumericValue(item.stock);
    });
    const total = Object.values(cat).reduce((s, c) => s + c.value, 0);
    return Object.entries(cat)
      .sort((a, b) => b[1].value - a[1].value)
      .map(([label, c]) => ({
        label,
        count: c.count,
        value: c.value,
        pct: total > 0 ? Math.round((c.value / total) * 100) : 0,
        dot: CAT_COLOR[label]?.dot ?? "bg-gray-400",
      }));
  }, [items]);

  // ── Table columns ──────────────────────────────────────────────────────────
  const columns = useMemo<CommonColumnConfig[]>(
    () => [
      {
        field: "name",
        headerName: "Product",
        visible: true,
        minWidth: 220,
        pinned: isMobile ? undefined : "left",
        cellRenderer: ({ data: row }: { data: InventoryItem }) => (
          <div className="flex items-center h-full" data-no-row-click="true">
            <Link
              to={`/inventory/${row.id}`}
              className="text-brand-600 hover:underline"
            >
              {row.name}
            </Link>
          </div>
        ),
      },

      {
        field: "category",
        headerName: "Category",
        visible: true,
        minWidth: 130,
        cellRenderer: ({ value }: { value: string }) => (
          <div className="flex h-full items-center">
            <span className="text-sm text-neutral-700 dark:text-neutral-dark-900 font-medium">
              {value}
            </span>
          </div>
        ),
      },
      {
        field: "company_name",
        headerName: "Company",
        visible: true,
        minWidth: 150,
        cellRenderer: ({
          value,
        }: {
          value: string;
          data: InventoryItem;
        }) => (
          <div className="flex h-full items-center">

            <span className="text-sm text-neutral-700 dark:text-neutral-dark-900 font-medium">
              {value}
            </span>


          </div>
        ),
      },
      {
        field: "seller_name",
        headerName: "Seller",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value: string }) => (
          <div className="flex h-full items-center">

            <span className="text-sm text-neutral-700 dark:text-neutral-dark-900">
              {value}
            </span>
          </div>
        ),
      },
      {
        field: "model_number",
        headerName: "Model Number",
        visible: true,
        minWidth: 150,
        cellRenderer: ({ value }: { value: string }) => (
          <div className="flex h-full items-center">
            <span className="text-sm text-neutral-700 dark:text-neutral-dark-900 font-medium">
              {value || "—"}
            </span>
          </div>
        ),
      },
      {
        field: "uom",
        headerName: "UOM",
        visible: true,
        minWidth: 100,
        cellRenderer: ({ value }: { value: string }) => (
          <div className="flex h-full items-center">
            <span className="text-sm text-neutral-700 dark:text-neutral-dark-900 font-medium">
              {value || "—"}
            </span>
          </div>
        ),
      },
      {
        field: "stock",
        headerName: "Stock",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value: number }) => (
          <div className="flex h-full items-center">
            <span className="text-sm font-bold text-neutral-900 dark:text-neutral-dark-950">
              {value.toLocaleString()}
            </span>
          </div>
        ),
      },
      {
        field: "price",
        headerName: "Price",
        visible: true,
        minWidth: 130,
        cellRenderer: ({ value }: { value: string }) => (
          <div className="flex h-full items-center gap-1">
            <span className="text-sm font-bold text-neutral-900 dark:text-neutral-dark-950">
              {parseFloat(value).toLocaleString("en-IN")}
            </span>
          </div>
        ),
      },
      {
        field: "created_by",
        headerName: "Created By",
        visible: true,
        minWidth: 180,
        cellRenderer: ({ value }: { value: string }) => (
          <div className="flex h-full items-center">
            <button
              type="button"
              data-no-row-click="true"
              className={clickableCellClassName}
              onClick={() => navigate(`/profile?userId=${value}`)}
            >
              {usersById[value] ?? "User"}
            </button>
          </div>
        ),
      },
      {
        field: "updated_by",
        headerName: "Updated By",
        visible: false,
        minWidth: 180,
        cellRenderer: ({ value }: { value: string }) => (
          <div className="flex h-full items-center">
            <span className="text-sm text-neutral-600 dark:text-neutral-dark-800">
              {usersById[value] ?? "User"}
            </span>
          </div>
        ),
      },
      {
        field: "actions",
        headerName: "Actions",
        visible: true,
        minWidth: 100,
        sortable: false,
        cellRenderer: ({ data: row }: { data: InventoryItem }) => (
          <div className="flex h-full items-center gap-1">
            {canUpdate && (
              <button
                onClick={() => setEditItem(row)}
                data-no-row-click="true"
                className="h-8 w-8 flex items-center justify-center text-brand-600"
                title="Edit"
              >
                <Pencil size={14} />
              </button>
            )}
            {canDelete && (
              <button
                onClick={() => setDeleteIds([row.id])}
                data-no-row-click="true"
                className="h-7 w-7 flex items-center justify-center rounded-lg text-red-600 transition-colors"

                title="Delete"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        ),
      },
    ],
    [canUpdate, canDelete, usersById, isMobile, navigate],
  );

  // ── List-view column state with localStorage persist ───────────────────────
  const [savedListColumns, setSavedListColumns] = useState<
    CommonColumnConfig[]
  >(() => {
    let cols = columns.map((column) => ({ ...column }));
    try {
      const savedVis = localStorage.getItem("inventoryTableColumns");
      if (savedVis) {
        const parsed: { field: string; visible: boolean }[] =
          JSON.parse(savedVis);
        cols = cols.map((c) => {
          const s = parsed.find((p) => p.field === c.field);
          return s ? { ...c, visible: s.visible } : c;
        });
      }
    } catch {
      /* ignore */
    }
    try {
      const savedOrder = localStorage.getItem("inventoryTableColumnOrder");
      if (savedOrder) {
        const order: string[] = JSON.parse(savedOrder);
        cols = [...cols].sort((a, b) => {
          const ai = order.indexOf(a.field),
            bi = order.indexOf(b.field);
          if (ai === -1 && bi === -1) return 0;
          if (ai === -1) return 1;
          if (bi === -1) return -1;
          return ai - bi;
        });
      }
    } catch {
      /* ignore */
    }
    return cols;
  });

  // Sync cellRenderers from columns (which depend on canUpdate/canDelete) into listColumns
  const listColumns = useMemo(() => {
    const mergedColumns = savedListColumns
      .map((column) => {
        const latestColumn = columns.find((nextColumn) => nextColumn.field === column.field);
        return latestColumn ? { ...latestColumn, visible: column.visible } : null;
      })
      .filter((column): column is CommonColumnConfig => Boolean(column));

    const missingColumns = columns
      .filter((column) => !mergedColumns.some((existing) => existing.field === column.field))
      .map((column) => ({ ...column }));

    return [...mergedColumns, ...missingColumns];
  }, [savedListColumns, columns]);



  const setListColumns = (cols: CommonColumnConfig[]) =>
    setSavedListColumns(cols);

  const handleListColumnsChange = (cols: CommonColumnConfig[]) => {
    setListColumns(cols);
    localStorage.setItem(
      "inventoryTableColumns",
      JSON.stringify(cols.map(({ field, visible }) => ({ field, visible }))),
    );
    // persist order
    localStorage.setItem(
      "inventoryTableColumnOrder",
      JSON.stringify(cols.map((c) => c.field)),
    );
  };

  const handleListColumnsReset = () => {
    setListColumns(columns.map((column) => ({ ...column })));
    localStorage.removeItem("inventoryTableColumns");
    localStorage.removeItem("inventoryTableColumnOrder");
    localStorage.removeItem("inventoryTableColumnWidths");
  };
  const handleCreate = (data: CreateInventoryItemInput) =>
    createMutation.mutate(data, { onSuccess: () => setShowAdd(false) });

  const handleCreateMovement = (
    data: Parameters<typeof createMovementMutation.mutate>[0],
  ) =>
    createMovementMutation.mutate(data, {
      onSuccess: () => setShowMovementAdd(false),
    });

  const handleUpdate = (data: UpdateInventoryItemInput) => {
    if (!editItem) return;
    updateMutation.mutate(
      { id: editItem.id, data },
      { onSuccess: () => setEditItem(null) },
    );
  };

  const handleDelete = () =>
    deleteMutation.mutate(
      { inventoryIds: deleteIds },
      {
        onSuccess: () => {
          setDeleteIds([]);
          dispatch(clearSelection());
        },
      },
    );

  const handleFiltersChange = (nextFilters: FilterValues) => {
    setPanelFilters(nextFilters);
    pendingFiltersRef.current = nextFilters;
  };

  const handleApplyFilters = () => {
    const nextFilters = {
      ...DEFAULT_INVENTORY_FILTERS,
      ...pendingFiltersRef.current,
    };
    setPanelFilters(nextFilters);
    setAppliedFilters(nextFilters);
    setPage(1);
    dispatch(
      setFilters({
        category: nextFilters.category || "all",
        status: nextFilters.stock || "all",
        search: debouncedSearch,
      }),
    );
  };

  const handleClearFilters = () => {
    pendingFiltersRef.current = DEFAULT_INVENTORY_FILTERS;
    setPanelFilters(DEFAULT_INVENTORY_FILTERS);
    setAppliedFilters(DEFAULT_INVENTORY_FILTERS);
    setPage(1);
    dispatch(
      setFilters({
        category: "all",
        status: "all",
        search: debouncedSearch,
      }),
    );
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) return <InventorySkeleton />;

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error) {
    const is403 = (error as any)?.response?.status === 403;
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-dark-50 p-4">
        <div className="card max-w-sm w-full p-8 text-center space-y-4">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto ${is403 ? "bg-amber-50 dark:bg-amber-900/20" : "bg-red-50 dark:bg-red-900/20"}`}
          >
            <AlertCircle
              className={`h-7 w-7 ${is403 ? "text-amber-500" : "text-red-500"}`}
            />
          </div>
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-dark-950">
              {is403 ? "Access Denied" : "Failed to Load"}
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-dark-700 mt-1">
              {is403
                ? "Your account doesn't have inventory permissions. Contact your admin."
                : "Something went wrong fetching inventory data."}
            </p>
          </div>
          <Button
            onClick={() => refetch()}
            variant={is403 ? "outline" : "primary"}
            size="sm"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  const isCardsView = viewMode === "cards";

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-1 flex-col gap-4 p-1">
        {/* Toolbar */}
        <div className="flex shrink-0 flex-col gap-3">
          <div className="flex items-center justify-between gap-3 flex-wrap w-full">
            <div className="flex w-full flex-col gap-2 2xl:flex-row 2xl:items-center">
              <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row md:items-center">
                <div>
                  <Input
                    placeholder="Search products..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    startIcon={
                      <Search size={14} className="text-neutral-400" />
                    }
                    className="flex-1 min-w-0 sm:min-w-[320px] 2xl:w-56 rounded-lg"
                  />
                </div>
                <div className="w-full">
                  <div className="min-w-[8rem] flex justify-center items-center"></div>
                </div>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end 2xl:flex-nowrap">
                {canCreate && (
                  <div className="grid w-full grid-cols-2 gap-2 p-1 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                    <Button
                      size="sm"
                      className="rounded-md p-[10px] bg-orange-500 px-4 text-white shadow-sm dark:hover:bg-neutral-900"
                      onClick={() => setShowAdd(true)}
                    >
                      <Plus size={14} className="mr-1" /> Create Inventory
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full rounded-md p-[10px] dark:hover:bg-neutral-900 sm:w-auto"
                      onClick={() => setShowMovementAdd(true)}
                    >
                      <ArrowRightLeft size={14} className="mr-1" /> Add Movement
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full rounded-md p-[10px] dark:hover:bg-neutral-900 sm:w-auto"
                      onClick={() => navigate("/inventory/repairs")}
                    >
                      <Wrench size={14} className="mr-1" /> Repairs
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full sm:w-auto rounded-md p-[10px]"
                      onClick={() => navigate("/inventory/types")}
                    >
                      <Boxes size={14} className="mr-1" /> Create Groups
                    </Button>
                  </div>
                )}

                <div className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:w-auto sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFilter((v) => !v)}
                    className={`relative flex w-full items-center justify-center gap-1.5 rounded-md border p-3 px-3.5 text-xs font-semibold shadow-sm sm:w-auto ${showFilter || activeFilterCount > 0
                      ? "border-brand-600 text-brand-600 hover:bg-transparent"
                      : "border-neutral-200 bg-white text-neutral-700 hover:border-orange-200 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-dark-900 dark:hover:bg-neutral-900"
                      }`}
                  >
                    <FilterIcon size={14} />
                    Filter
                  </Button>
                  {!isCardsView && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => columnPanelRef.current?.openPanel()}
                      className="relative flex w-full items-center justify-center gap-1.5 rounded-md border p-3 px-3.5 text-xs font-semibold shadow-sm sm:w-auto border-neutral-200 bg-white text-neutral-700 hover:border-orange-200 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-dark-900 dark:hover:bg-neutral-900"
                    >
                      <Columns2 size={14} />
                      Columns
                    </Button>
                  )}
                  <Tabs
                    tabs={VIEW_TABS}
                    selected={viewMode}
                    onChange={(v) =>
                      dispatch(setViewMode(v as "cards" | "list"))
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ── Main layout ── */}
          <div className="grid grid-cols-12 gap-5 min-h-0">
            {/* ── Left Sidebar: stats stacked + summary ── */}
            <aside
              className={`col-span-12 md:col-span-4 xl:col-span-2 min-w-0 xl:max-w-[400px] ${isMobile ? "grid grid-cols-2 gap-3" : "flex flex-col gap-3"}`}
            >
              {/* 4 stat cards stacked vertically */}
              {stats.map((s) => (
                <div
                  key={s.label}
                  className={`card p-4 flex items-center gap-3 border border-neutral-200 dark:border-neutral-800 ${s.accent}`}
                >
                  <div className={`${s.iconBg} p-2.5 rounded-xl shrink-0`}>
                    <span className={s.iconColor}>{s.icon}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-neutral-500 dark:text-neutral-dark-700 truncate">
                      {s.label}
                    </p>
                    <p className="text-md font-bold text-neutral-900 dark:text-neutral-dark-950 leading-tight break-words">
                      {s.value}
                    </p>
                    <p className="text-xs text-neutral-400 dark:text-neutral-dark-600">
                      {s.sub}
                    </p>
                  </div>
                </div>
              ))}
              <div
                className={`card p-4 dark:bg-neutral-900 space-y-4 xl:sticky xl:top-5 border-neutral-200 dark:border-neutral-800 ${isMobile ? "col-span-2" : ""}`}
              >
                <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-dark-950 uppercase tracking-wider">
                  Summary
                </h3>

                {/* Per-category stock */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-dark-700 uppercase tracking-wider">
                    Stock by Category
                  </p>
                  {breakdown.map((b) => (
                    <div
                      key={b.label}
                      className="flex items-center justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-dark-300 last:border-0"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${b.dot} shrink-0`}
                        />
                        <span className="text-xs font-medium text-neutral-700 dark:text-neutral-dark-900">
                          {b.label}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-neutral-900 dark:text-neutral-dark-950">
                        {b.count.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Stock health */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-dark-700 uppercase tracking-wider">
                    Stock Health
                  </p>
                  {[
                    {
                      label: "In Stock",
                      count: items.filter((i) => toNumericValue(i.stock) >= 50)
                        .length,
                      color: "bg-emerald-500",
                    },
                    {
                      label: "Low Stock",
                      count: items.filter(
                        (i) =>
                          toNumericValue(i.stock) > 0 &&
                          toNumericValue(i.stock) < 50,
                      ).length,
                      color: "bg-amber-500",
                    },
                    {
                      label: "Out of Stock",
                      count: items.filter((i) => toNumericValue(i.stock) === 0)
                        .length,
                      color: "bg-red-500",
                    },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${s.color}`} />
                        <span className="text-xs text-neutral-600 dark:text-neutral-dark-800">
                          {s.label}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-neutral-900 dark:text-neutral-dark-950">
                        {s.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>

            {/* ── Middle: main content ── */}
            <div className="col-span-12 md:col-span-7 xl:col-span-7 min-w-0 xl:max-w-[1400px]">
              <div className="min-w-0 rounded-md">
                {/* Toolbar */}
                <div className="mb-5 hidden shrink-0 flex-col gap-3">
                  <div className="flex items-center justify-between gap-3 flex-wrap w-full">
                    <div className="flex w-full flex-col gap-2 2xl:flex-row 2xl:items-center">
                      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                        <Tabs
                          tabs={VIEW_TABS}
                          selected={viewMode}
                          onChange={(v) =>
                            dispatch(setViewMode(v as "cards" | "list"))
                          }
                        />
                        <Input
                          placeholder="Search products..."
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          startIcon={
                            <Search size={14} className="text-neutral-400" />
                          }
                          className="flex-1 min-w-0 sm:min-w-[220px] 2xl:w-56"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:justify-end 2xl:flex-nowrap">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowFilter((v) => !v)}
                          className={`relative flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold shadow-sm ${showFilter || activeFilterCount > 0
                            ? "border-orange-600 bg-orange-50 text-orange-700 dark:border-orange-700 dark:bg-orange-950/20 dark:text-orange-300 dark:hover:!bg-neutral-900"
                            : "border-neutral-200 bg-white text-neutral-700 hover:border-orange-200 hover:bg-orange-50/60 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:!bg-neutral-900"
                            }`}
                        >
                          <SlidersHorizontal size={14} />
                          Filter
                        </Button>
                        {canCreate && (
                          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-200 bg-white/90 p-1 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-xl"
                              onClick={() => setShowMovementAdd(true)}
                            >
                              <ArrowRightLeft size={14} className="mr-1" />{" "}
                              Movements
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-xl"
                              onClick={() => navigate("/inventory/repairs")}
                            >
                              <Wrench size={14} className="mr-1" /> Repairs
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-xl"
                              onClick={() => navigate("/inventory/types")}
                            >
                              <Boxes size={14} className="mr-1" /> Types
                            </Button>
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => setShowAdd(true)}
                            >
                              <Plus size={14} className="mr-1" /> New Item
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  {/* ── Cards view ── */}
                  {isCardsView && (
                    <>
                      <div
                        className={`grid min-w-0 gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}
                      >
                        {items.map((item) => {
                          return (
                            <article
                              key={item.id}
                              onClick={() => navigate(`/inventory/${item.id}`)}
                              className="group relative rounded-md border cursor-pointer transition-all duration-200 overflow-hidden border-[#f0e6dc] dark:border-neutral-800 hover:border-orange-300 hover:shadow-lg"
                            >
                              {/* ── Image area ── */}
                              <div className="relative h-48 bg-white dark:bg-neutral-900 flex items-center justify-center overflow-hidden">
                                <ImageSlot src={item.image} alt={item.name} />
                                {/* category pill top-right */}
                                <span
                                  className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full border ${catBadge(item.category)}`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${CAT_COLOR[item.category]?.dot ?? "bg-gray-400"}`}
                                  />
                                  {item.category}
                                </span>
                              </div>

                              {/* ── Content ── */}
                              <div className="bg-white dark:bg-neutral-900 px-4 pt-3 pb-4">
                                {/* Name + manufacturer */}
                                <div className="text-start flex gap-5 mb-3">
                                  <h3 className="font-semibold text-[#1f1207] dark:text-neutral-dark-950 text-[18px] leading-snug">
                                    {item.name}
                                  </h3>
                                  <p className="text-xs uppercase tracking-widest text-[#b47652] dark:text-orange-400 mt-1 font-[10px]">
                                    {item.company_name}
                                  </p>
                                </div>

                                {/* Stock pill row */}
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex-1 flex items-center gap-2 bg-[#fff2e0] dark:bg-orange-900/20 rounded-2xl px-3 py-2">
                                    <span className="text-xs text-[#a45c1a] dark:text-orange-400 font-medium">
                                      Stock
                                    </span>
                                    <span className="text-sm font-bold text-[#2d1f0a] dark:text-neutral-dark-950">
                                      {formatStatQuantity(
                                        toNumericValue(item.stock),
                                      )}
                                    </span>
                                    <span
                                      className={`ml-auto text-xs font-semibold ${toNumericValue(item.stock) === 0
                                        ? "text-red-500"
                                        : toNumericValue(item.stock) < 50
                                          ? "text-amber-500"
                                          : "text-emerald-600"
                                        }`}
                                    >
                                      {stockLabel(toNumericValue(item.stock))}
                                    </span>
                                  </div>
                                  {/* Price */}
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <IndianRupee
                                      size={11}
                                      className="text-[#a45c1a] dark:text-orange-400"
                                    />
                                    <span className="text-sm font-bold text-[#2d1f0a] dark:text-neutral-dark-950">
                                      {parseFloat(item.price).toLocaleString(
                                        "en-IN",
                                      )}
                                    </span>
                                  </div>
                                </div>

                                {/* Actions */}
                                <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#f4dfd1] dark:border-neutral-dark-300">
                                  <p className="text-xs text-neutral-400 dark:text-neutral-dark-600 truncate max-w-[140px]">
                                    {item.model_number} · {item.seller_name}
                                  </p>
                                  <div
                                    className="flex gap-1"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {canUpdate && (
                                      <button
                                        onClick={() => setEditItem(item)}
                                        data-no-row-click="true"
                                        className="h-7 w-7 flex items-center justify-center rounded-lg text-brand-600 transition-colors"
                                      >
                                        <Pencil size={13} />
                                      </button>
                                    )}
                                    {canDelete && (
                                      <button
                                        onClick={() => setDeleteIds([item.id])}
                                        data-no-row-click="true"
                                        className="h-7 w-7 flex items-center justify-center rounded-lg text-red-600 transition-colors"
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </article>
                          );
                        })}

                        {items.length === 0 && (
                          <div className="col-span-3 py-20 text-center">
                            <Package
                              size={44}
                              className="mx-auto mb-3 text-neutral-200 dark:text-neutral-dark-400"
                            />
                            <p className="text-sm font-medium text-neutral-500 dark:text-neutral-dark-700">
                              No items found
                            </p>
                            <p className="text-xs text-neutral-400 dark:text-neutral-dark-600 mt-1">
                              Try adjusting your search or inventory filters
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Cards pagination */}
                      {pagination && pagination.total > pagination.limit && (
                        <div className="mt-5 flex items-center justify-between border-t border-neutral-200 dark:border-neutral-dark-300 pt-4">
                          <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">
                            {(page - 1) * pagination.limit + 1}–
                            {Math.min(page * pagination.limit, pagination.total)}{" "}
                            of {pagination.total}
                          </p>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={page === 1}
                              onClick={() => setPage((p) => p - 1)}
                            >
                              Previous
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={
                                page >=
                                Math.ceil(pagination.total / pagination.limit)
                              }
                              onClick={() => setPage((p) => p + 1)}
                            >
                              Next
                            </Button>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* ── List view ── */}
                  {!isCardsView &&
                    (() => {
                      const listTotal = pagination?.total ?? items.length;
                      const effectivePageSize = pagination?.limit ?? pageSize;
                      const listTotalPages = Math.max(
                        1,
                        Math.ceil(listTotal / effectivePageSize),
                      );
                      return (
                        <CommonTable
                          entityKey="inventory"
                          className="rounded-xl"
                          style={{ minHeight: 520 }}
                          columns={listColumns}
                          defaultColumns={columns}
                          data={items}
                          loading={isLoading}
                          pinSelectionColumn={!isMobile}
                          page={pagination?.page ?? page}
                          pageSize={effectivePageSize}
                          total={listTotal}
                          totalPages={listTotalPages}
                          onPageChange={(p: number, ps: number) => {
                            setPage(p);
                            setPageSize(ps);
                          }}
                          onSelectionChanged={(ids: string[]) =>
                            dispatch(setSelectedItems(ids))
                          }
                          refColumnPanel={columnPanelRef}
                          onColumnsChange={handleListColumnsChange}
                          onResetColumns={handleListColumnsReset}
                          gridOptions={{
                            suppressCellFocus: false,
                          }}
                        />
                      );
                    })()}
                </div>
              </div>
            </div>

            {/* ── Left Sidebar: summary ── */}
            <aside className="col-span-12 xl:col-span-3 hidden">
              <div className="card p-4 space-y-4 sticky top-5">
                <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-dark-950 uppercase tracking-wider">
                  Summary
                </h3>

                {/* Total value highlight */}
                <div className="rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-4 text-white">
                  <p className="text-xs text-brand-100 font-medium">
                    Total Inventory Value
                  </p>
                  <p className="text-2xl font-bold mt-1">
                    ₹
                    {(
                      items.reduce(
                        (s, i) =>
                          s + toNumericValue(i.price) * toNumericValue(i.stock),
                        0,
                      ) / 100000
                    ).toFixed(2)}
                    L
                  </p>
                  <p className="text-xs text-brand-200 mt-1">
                    {items.length} products
                  </p>
                </div>

                {/* Per-category stock */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-dark-700 uppercase tracking-wider">
                    Stock by Category
                  </p>
                  {breakdown.map((b) => (
                    <div
                      key={b.label}
                      className="flex items-center justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-dark-300 last:border-0"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${b.dot} shrink-0`}
                        />
                        <span className="text-xs font-medium text-neutral-700 dark:text-neutral-dark-900">
                          {b.label}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-neutral-900 dark:text-neutral-dark-950">
                        {b.count.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Stock health */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-dark-700 uppercase tracking-wider">
                    Stock Health
                  </p>
                  {[
                    {
                      label: "In Stock",
                      count: items.filter((i) => toNumericValue(i.stock) >= 50)
                        .length,
                      color: "bg-emerald-500",
                    },
                    {
                      label: "Low Stock",
                      count: items.filter(
                        (i) =>
                          toNumericValue(i.stock) > 0 &&
                          toNumericValue(i.stock) < 50,
                      ).length,
                      color: "bg-amber-500",
                    },
                    {
                      label: "Out of Stock",
                      count: items.filter((i) => toNumericValue(i.stock) === 0)
                        .length,
                      color: "bg-red-500",
                    },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${s.color}`} />
                        <span className="text-xs text-neutral-600 dark:text-neutral-dark-800">
                          {s.label}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-neutral-900 dark:text-neutral-dark-950">
                        {s.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
            {/* ── Right Sidebar: charts & breakdown ── */}
            <aside className="col-span-12 md:col-span-12 xl:col-span-3 min-w-0 xl:max-w-[500px]">
              <div className="card p-4 space-y-5 xl:sticky xl:top-5 dark:bg-neutral-900 min-h-[70vh]">
                {/* Breakdown */}
                <div>
                  <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-dark-950 uppercase tracking-wider mb-3">
                    Value Breakdown
                  </h3>

                  {breakdown.length > 0 ? (
                    <div className="space-y-2.5 ">
                      {breakdown.map((b) => (
                        <div key={b.label}>
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full ${b.dot} shrink-0`}
                              />
                              <span className="text-xs font-medium text-neutral-800 dark:text-neutral-dark-950">
                                {b.label}
                              </span>
                            </div>
                            <span className="text-xs font-bold text-neutral-900 dark:text-neutral-dark-950">
                              {b.pct}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-dark-300 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${b.dot} transition-all duration-700`}
                              style={{ width: `${b.pct}%` }}
                            />
                          </div>
                          <p className="text-xs text-neutral-400 dark:text-neutral-dark-600 mt-0.5">
                            {b.count.toLocaleString()} units · ₹
                            {(b.value / 1000).toFixed(0)}K
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-6 text-center dark:border-neutral-dark-300 dark:bg-neutral-900/40">
                      <p className="text-sm font-medium text-neutral-700 dark:text-neutral-dark-900">
                        No value breakdown available right now.
                      </p>
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-dark-700">
                        Add inventory items or clear filters to see category-wise value here.
                      </p>
                    </div>
                  )}
                </div>

                {/* Chart */}
                {items.length > 0 && (
                  <div className="border-t border-neutral-200 dark:border-neutral-dark-300 pt-4">
                    <InventoryChart data={items} theme={theme} />
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>

        {/* ── Modals ── */}
        <AddInventoryModal
          isOpen={showAdd}
          onClose={() => setShowAdd(false)}
          onSubmit={handleCreate}
          isLoading={createMutation.isPending}
          categoryOptions={categoryOptions}
          theme={theme}
        />

        <AddInventoryMovementModal
          isOpen={showMovementAdd}
          onClose={() => setShowMovementAdd(false)}
          onSubmit={handleCreateMovement}
          isLoading={createMovementMutation.isPending}
          inventoryOptions={items}
        />

        {editItem && (
          <EditInventoryModal
            isOpen={!!editItem}
            onClose={() => setEditItem(null)}
            onSubmit={handleUpdate}
            item={editItem}
            isLoading={updateMutation.isPending}
            categoryOptions={categoryOptions}
            theme={theme}
          />
        )}

        <CommonFilterPanel
          open={showFilter}
          onClose={() => setShowFilter(false)}
          entityKey="inventory"
          title="Inventory Filters"
          filterFields={[
            {
              key: "category",
              label: "Category",
              asyncLoadOptions: async () => [
                ...categoryOptions.map((c) => ({ value: c, label: c })),
              ],
            },
            {
              key: "stock",
              label: "Stock Status",
              asyncLoadOptions: async () => [
                { value: "in", label: "In Stock" },
                { value: "low", label: "Low Stock" },
                { value: "out", label: "Out of Stock" },
              ],
            },
            {
              key: "min_stock",
              label: "Min Stock",
              type: "number",
            },
            {
              key: "max_stock",
              label: "Max Stock",
              type: "number",
            },
            {
              key: "min_price",
              label: "Min Price",
              type: "number",
            },
            {
              key: "max_price",
              label: "Max Price",
              type: "number",
            },
            {
              key: "created_by",
              label: "Created By",
              asyncLoadOptions: async (inputValue?: string) => {
                const users = usersResponse?.data ?? [];
                const filteredUsers = inputValue
                  ? users.filter(user =>
                    user.fullName?.toLowerCase().includes(inputValue.toLowerCase()) ||
                    user.email?.toLowerCase().includes(inputValue.toLowerCase())
                  )
                  : users;

                return [
                  ...filteredUsers.map(user => ({
                    value: user.fullName?.trim() || user.email || "",
                    label: user.fullName?.trim() || user.email || "User"
                  }))
                ];
              },
            },
            {
              key: "updated_by",
              label: "Updated By",
              asyncLoadOptions: async (inputValue?: string) => {
                const users = usersResponse?.data ?? [];
                const filteredUsers = inputValue
                  ? users.filter(user =>
                    user.fullName?.toLowerCase().includes(inputValue.toLowerCase()) ||
                    user.email?.toLowerCase().includes(inputValue.toLowerCase())
                  )
                  : users;

                return [
                  ...filteredUsers.map(user => ({
                    value: user.fullName?.trim() || user.email || "",
                    label: user.fullName?.trim() || user.email || "User"
                  }))
                ];
              },
            },
            {
              key: "created_from",
              label: "Created From",
              type: "date",
              max: () => TODAY_INPUT_DATE,
            },
            {
              key: "created_to",
              label: "Created To",
              type: "date",
              min: (filters) => filters.created_from || undefined,
              max: () => TODAY_INPUT_DATE,
            },
            {
              key: "updated_from",
              label: "Updated From",
              type: "date",
              max: () => TODAY_INPUT_DATE,
            },
            {
              key: "updated_to",
              label: "Updated To",
              type: "date",
              min: (filters) => filters.updated_from || undefined,
              max: () => TODAY_INPUT_DATE,
            },
            {
              key: "sortBy",
              label: "Sort By",
              asyncLoadOptions: async () => [
                { value: "", label: "Created Date" },
                { value: "updated_at", label: "Updated Date" },
                { value: "category", label: "Category" },
                { value: "stock", label: "Stock" },
                { value: "price", label: "Price" },
              ],
            },
            {
              key: "sortOrder",
              label: "Sort Order",
              asyncLoadOptions: async () => [
                { value: "desc", label: "Descending" },
                { value: "asc", label: "Ascending" },
              ],
            },
          ]}
          filters={panelFilters}
          onFiltersChange={handleFiltersChange}
          onApplyFilters={handleApplyFilters}
          onClearFilters={handleClearFilters}
          defaultFilters={DEFAULT_INVENTORY_FILTERS}
        />

        <ConfirmationDialog
          open={deleteIds.length > 0}
          onClose={() => setDeleteIds([])}
          onConfirm={handleDelete}
          title="Delete Items"
          message={`Are you sure you want to delete ${deleteIds.length} item(s)? This cannot be undone.`}
          confirmText="Delete"
          type="danger"
          isLoading={deleteMutation.isPending}
        />
      </div>
    </div>
  );
}

