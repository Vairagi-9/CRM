import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  IndianRupee,
  Package,
  Pencil,
  ShoppingBag,
  Warehouse,
} from "lucide-react";
import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import EditInventoryModal from "@/components/form/inventory/EditInventoryModal";
import CommonFilterPanel, {
  type FilterFieldConfig,
  type FilterValues,
  TODAY_INPUT_DATE,
} from "@/components/core/table/CommonFilterPanel";
import {
  useDeleteInventoryItemsMutation,
  useGetInventoryHistoryQuery,
  useGetInventoryItemQuery,
  useGetInventoryMovementsByInventoryQuery,
  useGetInventoryTypesQuery,
  useUpdateInventoryItemMutation,
  type UpdateInventoryItemInput,
} from "@/services/operations/inventoryAPI";
import { useAppSelector } from "@/store/hooks";

const DEFAULT_HISTORY_FILTERS: FilterValues = {
  search: "",
  po_number: "",
  order_date_from: "",
  order_date_to: "",
  sortBy: "created_at",
  sortOrder: "desc",
};

const HISTORY_SORT_OPTIONS = [
  { value: "created_at", label: "History Created" },
  { value: "order_date", label: "Order Date" },
  { value: "project_name", label: "Project Name" },
  { value: "quantity", label: "Quantity" },
  { value: "unit_price", label: "Unit Price" },
  { value: "total_price", label: "Total Price" },
  { value: "po_number", label: "PO Number" },
];

const HISTORY_FILTER_FIELDS: FilterFieldConfig[] = [
  {
    key: "search",
    label: "Search",
    type: "text",
  },
  {
    key: "po_number",
    label: "PO Number",
    type: "text",
  },
  {
    key: "order_date_from",
    label: "Order Date From",
    type: "date",
    max: () => TODAY_INPUT_DATE,
  },
  {
    key: "order_date_to",
    label: "Order Date To",
    type: "date",
    min: (filters) => filters.order_date_from || undefined,
    max: () => TODAY_INPUT_DATE,
  },
  {
    key: "sortBy",
    label: "Sort By",
    type: "select",
    options: HISTORY_SORT_OPTIONS,
  },
  {
    key: "sortOrder",
    label: "Sort Order",
    type: "select",
    options: [
      { value: "desc", label: "Descending" },
      { value: "asc", label: "Ascending" },
    ],
  },
];

const CAT_BADGE: Record<string, string> = {
  Inverters: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800",
  Batteries: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800",
  Panels: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-400 dark:border-violet-800",
  Accessories: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800",
  Devices: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800",
  "485": "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-400 dark:border-cyan-800",
  "232": "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-900/20 dark:text-fuchsia-400 dark:border-fuchsia-800",
  WIFI: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/20 dark:text-teal-400 dark:border-teal-800",
};

const formatCurrency = (value: string | number | undefined) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(typeof value === "string" ? Number(value) : value ?? 0);

const formatDate = (value?: string, includeTime = false) => {
  if (!value) return "N/A";
  return new Date(value).toLocaleString("en-IN", includeTime ? {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  } : {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const stockStatus = (stock: number) => {
  if (stock === 0) return { label: "Out of Stock", cls: "text-red-500" };
  if (stock < 50) return { label: "Low Stock", cls: "text-amber-500" };
  return { label: "In Stock", cls: "text-emerald-600" };
};

function DetailStat({
  label,
  value,
  subValue,
  icon,
}: {
  label: string;
  value: string;
  subValue?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] text-neutral-500 dark:text-neutral-dark-700">{label}</p>
          <p className="mt-1 text-xl font-semibold text-neutral-900 dark:text-neutral-dark-950">{value}</p>
          {subValue ? <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-dark-700">{subValue}</p> : null}
        </div>
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400">
          {icon}
        </span>
      </div>
    </div>
  );
}

export default function InventoryDetailsPage() {
  const { inventoryId } = useParams<{ inventoryId: string }>();
  const navigate = useNavigate();
  const theme = useAppSelector((state) => state.auth.theme);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [historyFilterOpen, setHistoryFilterOpen] = useState(false);
  const [historyFilters, setHistoryFilters] = useState<FilterValues>(DEFAULT_HISTORY_FILTERS);

  const { data: itemResponse, isLoading, isError, refetch } = useGetInventoryItemQuery(inventoryId);
  const { data: inventoryTypesData } = useGetInventoryTypesQuery({ limit: 100, sortBy: "type_name", sortOrder: "asc" });
  const {
    data: historyResponse,
    isLoading: historyLoading,
    isError: historyError,
  } = useGetInventoryHistoryQuery(inventoryId, {
    page: 1,
    limit: 100,
    ...(historyFilters.search && { search: historyFilters.search }),
    ...(historyFilters.po_number && { po_number: historyFilters.po_number }),
    ...(historyFilters.order_date_from && { order_date_from: historyFilters.order_date_from }),
    ...(historyFilters.order_date_to && { order_date_to: historyFilters.order_date_to }),
    sortBy: (historyFilters.sortBy || "created_at") as "created_at" | "order_date" | "project_name" | "quantity" | "unit_price" | "total_price" | "po_number",
    sortOrder: (historyFilters.sortOrder || "desc") as "asc" | "desc",
  });
  const {
    data: movementHistoryResponse,
    isLoading: movementHistoryLoading,
    isError: movementHistoryError,
  } = useGetInventoryMovementsByInventoryQuery(
    inventoryId,
    {
      page: 1,
      limit: 100,
      sortBy: "created_at",
      sortOrder: "desc",
    },
    Boolean(inventoryId),
  );
  const updateMutation = useUpdateInventoryItemMutation();
  const deleteMutation = useDeleteInventoryItemsMutation();

  const item = itemResponse?.data;
  const history = useMemo(() => historyResponse?.data ?? [], [historyResponse?.data]);
  const repairMovements = useMemo(
    () =>
      (movementHistoryResponse?.data ?? []).filter(
        (movement) =>
          movement.movement_type === "REPAIR_OUT" ||
          movement.movement_type === "REPAIR_IN" ||
          movement.movement_type === "IN_STOCK",
      ),
    [movementHistoryResponse?.data],
  );
  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...(inventoryTypesData?.data ?? []).map((type) => type.type_name?.trim()),
          item?.category?.trim(),
        ].filter((value): value is string => Boolean(value))),
      ),
    [inventoryTypesData?.data, item?.category],
  );
  const historyPagination = historyResponse?.meta?.pagination;
  const historyTotalQuantity = useMemo(
    () => history.reduce((sum, entry) => sum + entry.quantity, 0),
    [history],
  );
  const historyTotalValue = useMemo(
    () => history.reduce((sum, entry) => sum + Number(entry.total_price ?? 0), 0),
    [history],
  );
  const panelSurfaceClass = "border-neutral-200 dark:border-neutral-800 dark:bg-neutral-900";
  const innerSurfaceClass = "rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900";

  const onUpdate = (data: UpdateInventoryItemInput) => {
    if (!item) return;
    updateMutation.mutate(
      { id: item.id, data },
      {
        onSuccess: () => {
          setEditOpen(false);
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className={`card rounded-2xl border p-4 ${panelSurfaceClass}`}>
          <div className="h-10 w-36 rounded-xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
          <div className="mt-4 h-8 w-72 rounded-xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
          <div className="mt-3 h-4 w-96 rounded-xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="h-[420px] rounded-3xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
          <div className="space-y-4">
            <div className="h-32 rounded-3xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
            <div className="h-32 rounded-3xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
            <div className="h-32 rounded-3xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !item) {
    return (
      <div className={`card rounded-2xl border p-8 text-center ${panelSurfaceClass}`}>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-900/20">
          <AlertCircle className="h-7 w-7 text-red-500" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">Inventory details not available</h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-dark-700">
          The product could not be loaded. It may have been deleted or the request failed.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" variant="secondary" className="h-10 rounded-lg px-4" onClick={() => navigate("/inventory")}>
            <ArrowLeft className="h-4 w-4" />
            Back to Inventory
          </Button>
          <Button type="button" className="h-10 rounded-lg px-4" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  const stock = stockStatus(item.stock);

  return (
    <div className="min-h-full space-y-4 pb-4 md:pb-6">
      <div className={`card rounded-2xl border p-4 shadow-[0_16px_40px_rgba(15,23,42,0.08)] ${panelSurfaceClass}`}>
        <div className="flex flex-col gap-4 p-3 lg:flex-row lg:items-start lg:justify-between">
          <div className=" ">
          
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950">{item.name}</h1>
                <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${CAT_BADGE[item.category] ?? "bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-900 dark:border-neutral-dark-300"}`}>
                  {item.category}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-dark-700">
                Review the product profile, stock position, and complete order usage history in one page.
              </p>
            </div>
          </div>

         <Button
              type="button"
              variant="secondary"
              className="h-10 rounded-lg px-3 text-[13px]"
              onClick={() => navigate("/inventory")}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Inventory
            </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.9fr]">
        <section className="space-y-4">
          <div className={`card overflow-hidden rounded-3xl border shadow-[0_16px_40px_rgba(15,23,42,0.06)] ${panelSurfaceClass}`}>
            <div className="grid gap-0 lg:grid-cols-[0.95fr_1.05fr]">
              <div className="relative flex min-h-[320px] items-center justify-center bg-[linear-gradient(135deg,#fff7ed_0%,#fef2f2_100%)] p-8 dark:bg-[linear-gradient(135deg,rgba(124,45,18,0.32)_0%,rgba(69,26,3,0.22)_100%)]">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="max-h-72 max-w-full object-contain" />
                ) : (
                  <div className="flex h-40 w-40 items-center justify-center rounded-[2rem] border border-dashed border-orange-200 bg-white/70 text-orange-400 dark:border-orange-900 dark:bg-black/10">
                    <Package className="h-16 w-16" />
                  </div>
                )}
              </div>

              <div className="space-y-5 p-6">
                <div className="grid gap-3 sm:grid-cols-2">
                  <DetailStat label="Unit Price" value={formatCurrency(item.price)} icon={<IndianRupee className="h-5 w-5" />} />
                  <DetailStat label="Stock" value={item.stock.toLocaleString("en-IN")} subValue={stock.label} icon={<Warehouse className="h-5 w-5" />} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className={innerSurfaceClass}>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-dark-700">Company</p>
                    <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{item.company_name || "N/A"}</p>
                  </div>
                  <div className={innerSurfaceClass}>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-dark-700">Seller</p>
                    <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{item.seller_name || "N/A"}</p>
                  </div>
                  <div className={`${innerSurfaceClass} sm:col-span-2`}>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-dark-700">Model Number</p>
                    <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{item.model_number || "N/A"}</p>
                  </div>
                </div>

                {item.description ? (
                  <div className={innerSurfaceClass}>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-dark-700">Description</p>
                    <p className="mt-2 text-sm leading-6 text-neutral-700 dark:text-neutral-dark-800">{item.description}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className={`card rounded-3xl border p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)] ${panelSurfaceClass}`}>
            <div className="flex flex-col gap-2 border-b border-neutral-200 pb-4 dark:border-neutral-dark-300 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">History</h2>
              
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-dark-700">
                <Button type="button" variant="secondary" className="h-9 rounded-lg px-3 text-[12px]" onClick={() => setHistoryFilterOpen(true)}>
                  Filter
                </Button>
                <span className="rounded-full bg-neutral-100 px-3 py-1 dark:bg-neutral-dark-200">
                  {historyPagination?.total ?? history.length} records
                </span>
                <span className="rounded-full hidden bg-orange-50 px-3 py-1 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300">
                  {historyTotalQuantity.toLocaleString("en-IN")} units loaded
                </span>
              </div>
            </div>

            {historyLoading ? (
              <div className="space-y-3 py-4">
                {[1, 2, 3].map((key) => (
                  <div key={key} className="h-24 rounded-2xl bg-neutral-100 dark:bg-neutral-dark-200/40" />
                ))}
              </div>
            ) : historyError ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-5 text-sm text-red-600 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300">
                History could not be loaded right now.
              </div>
            ) : history.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                <ShoppingBag className="h-10 w-10 text-neutral-300 dark:text-neutral-dark-500" />
                <div>
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">No history found</p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">This item has not been used in any linked orders yet.</p>
                </div>
              </div>
            ) : (
              <div className="max-h-[560px] space-y-3 overflow-y-auto py-4 pr-1">
                {history.map((entry, index) => (
                  <div
                    key={`${entry.project_id ?? "project"}-${entry.po_number ?? "po"}-${entry.order_item_created_at}-${index}`}
                    className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-900/20 dark:text-orange-300">
                            {entry.po_number || "PO not available"}
                          </span>
                          <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                            {entry.project_name || "Project not available"}
                          </span>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                          <div>
                            <p className="text-[11px] uppercase tracking-[0.08em] text-neutral-400 dark:text-neutral-dark-600">Order Date</p>
                            <p className="mt-1 text-sm font-medium text-neutral-700 dark:text-neutral-dark-900">{formatDate(entry.order_date)}</p>
                          </div>
                          <div>
                            <p className="text-[11px] uppercase tracking-[0.08em] text-neutral-400 dark:text-neutral-dark-600">Quantity</p>
                            <p className="mt-1 text-sm font-medium text-neutral-700 dark:text-neutral-dark-900">{entry.quantity.toLocaleString("en-IN")}</p>
                          </div>
                          <div>
                            <p className="text-[11px] uppercase tracking-[0.08em] text-neutral-400 dark:text-neutral-dark-600">Unit Price</p>
                            <p className="mt-1 text-sm font-medium text-neutral-700 dark:text-neutral-dark-900">{formatCurrency(entry.unit_price)}</p>
                          </div>
                          <div>
                            <p className="text-[11px] uppercase tracking-[0.08em] text-neutral-400 dark:text-neutral-dark-600">Total Price</p>
                            <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{formatCurrency(entry.total_price)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-neutral-50 px-4 py-3 text-sm dark:bg-neutral-dark-200/50">
                        <p className="text-[11px] uppercase tracking-[0.08em] text-neutral-400 dark:text-neutral-dark-600">Order_Item_Created_At</p>
                        <p className="mt-1 flex items-center gap-2 font-medium text-neutral-700 dark:text-neutral-dark-900">
                          <CalendarDays className="h-4 w-4" />
                          {formatDate(entry.order_item_created_at, true)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={`card rounded-3xl border p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)] ${panelSurfaceClass}`}>
            <div className="flex flex-col gap-2 border-b border-neutral-200 pb-4 dark:border-neutral-dark-300 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">Repair Movement History</h2>
                <p className="text-sm text-neutral-500 dark:text-neutral-dark-700">
                  Track when this inventory item went out for repair and when it was added back into main stock.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-dark-700">
                <span className="rounded-full bg-neutral-100 px-3 py-1 dark:bg-neutral-dark-200">
                  {repairMovements.length} records
                </span>
              </div>
            </div>

            {movementHistoryLoading ? (
              <div className="space-y-3 py-4">
                {[1, 2, 3].map((key) => (
                  <div key={key} className="h-20 rounded-2xl bg-neutral-100 dark:bg-neutral-dark-200/40" />
                ))}
              </div>
            ) : movementHistoryError ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-5 text-sm text-red-600 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300">
                Repair movement history could not be loaded right now.
              </div>
            ) : repairMovements.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                <Package className="h-10 w-10 text-neutral-300 dark:text-neutral-dark-500" />
                <div>
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">No repair history found</p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">This item does not have repair in or repair out movements yet.</p>
                </div>
              </div>
            ) : (
              <div className="max-h-[420px] space-y-3 overflow-y-auto py-4 pr-1">
                {repairMovements.map((movement) => {
                  const isRepairIn = movement.movement_type === "REPAIR_IN";
                  const isInStock = movement.movement_type === "IN_STOCK";
                  return (
                    <div
                      key={movement.id}
                      className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
                    >
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                isInStock
                                  ? "bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300"
                                  : isRepairIn
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300"
                                  : "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300"
                              }`}
                            >
                              {isInStock
                                ? "In Stock"
                                : isRepairIn
                                  ? "Repair In"
                                  : "Repair Out"}
                            </span>
                            <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                              Qty: {movement.quantity.toLocaleString("en-IN")}
                              {movement.uom ? ` ${movement.uom}` : ""}
                            </span>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                            <div>
                              <p className="text-[11px] uppercase tracking-[0.08em] text-neutral-400 dark:text-neutral-dark-600">Serial Number</p>
                              <p className="mt-1 text-sm font-medium text-neutral-700 dark:text-neutral-dark-900">{movement.serial_number || "-"}</p>
                            </div>
                            <div>
                              <p className="text-[11px] uppercase tracking-[0.08em] text-neutral-400 dark:text-neutral-dark-600">Reference</p>
                              <p className="mt-1 text-sm font-medium text-neutral-700 dark:text-neutral-dark-900">{movement.reference_type || "Manual"}</p>
                            </div>
                            <div>
                              <p className="text-[11px] uppercase tracking-[0.08em] text-neutral-400 dark:text-neutral-dark-600">Status</p>
                              <p className="mt-1 text-sm font-medium text-neutral-700 dark:text-neutral-dark-900">{movement.status || "-"}</p>
                            </div>
                          </div>
                          {movement.remarks ? (
                            <div className="rounded-2xl bg-neutral-50 px-4 py-3 text-sm text-neutral-700 dark:bg-neutral-dark-200/50 dark:text-neutral-dark-900">
                              {movement.remarks}
                            </div>
                          ) : null}
                        </div>

                        <div className="rounded-2xl bg-neutral-50 px-4 py-3 text-sm dark:bg-neutral-dark-200/50">
                          <p className="text-[11px] uppercase tracking-[0.08em] text-neutral-400 dark:text-neutral-dark-600">Created At</p>
                          <p className="mt-1 flex items-center gap-2 font-medium text-neutral-700 dark:text-neutral-dark-900">
                            <CalendarDays className="h-4 w-4" />
                            {formatDate(movement.created_at, true)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </section>

        <aside className="space-y-4">
          <DetailStat label="Current Stock Status" value={stock.label} subValue={item.stock === 0 ? "Immediate replenishment may be needed." : "Based on live stock count."} icon={<Package className={`h-5 w-5 ${stock.cls}`} />} />
          <DetailStat label="Created On" value={formatDate(item.created_at)} subValue="Initial product record creation" icon={<CalendarDays className="h-5 w-5" />} />
          <DetailStat label="Updated On" value={formatDate(item.updated_at ?? item.created_at)} subValue="Latest saved inventory change" icon={<Pencil className="h-5 w-5" />} />

          <div className={`card rounded-3xl border p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)] ${panelSurfaceClass}`}>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">Usage Snapshot</h2>
            <div className="mt-4 space-y-4">
              <div className="rounded-2xl bg-orange-50 p-4 dark:bg-orange-900/20">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-orange-700 dark:text-orange-300">Total Used Value</p>
                <p className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-neutral-dark-950">{formatCurrency(historyTotalValue)}</p>
                <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-dark-700">Calculated from the loaded history records.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <div className={innerSurfaceClass}>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-dark-700">Projects</p>
                  <p className="mt-2 text-xl font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    {new Set(history.map((entry) => entry.project_id).filter(Boolean)).size}
                  </p>
                </div>
                <div className={innerSurfaceClass}>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-dark-700">Order Lines</p>
                  <p className="mt-2 text-xl font-semibold text-neutral-900 dark:text-neutral-dark-950">{historyPagination?.total ?? history.length}</p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

        <EditInventoryModal
          isOpen={editOpen}
          onClose={() => setEditOpen(false)}
          onSubmit={onUpdate}
          item={item}
          isLoading={updateMutation.isPending}
          categoryOptions={categoryOptions}
          theme={theme}
        />

      <ConfirmationDialog
        open={deleteOpen}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeleteOpen(false);
          }
        }}
        onConfirm={() => {
          deleteMutation.mutate(
            { inventoryIds: [item.id] },
            {
              onSuccess: () => {
                setDeleteOpen(false);
                navigate("/inventory");
              },
            },
          );
        }}
        title="Delete inventory item?"
        message={`This will remove ${item.name} from inventory. This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteMutation.isPending}
      />

      <CommonFilterPanel
        open={historyFilterOpen}
        onClose={() => setHistoryFilterOpen(false)}
        entityKey="inventory-history"
        title="History Filters"
        hideSaved
        filters={historyFilters}
        defaultFilters={DEFAULT_HISTORY_FILTERS}
        onFiltersChange={setHistoryFilters}
        onApplyFilters={() => undefined}
        onClearFilters={() => setHistoryFilters(DEFAULT_HISTORY_FILTERS)}
        filterFields={HISTORY_FILTER_FIELDS}
      />
    </div>
  );
}
