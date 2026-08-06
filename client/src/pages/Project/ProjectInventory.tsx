import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  ShoppingCart,
  TrendingUp,
  Wallet,
  Box,
  ChevronRight,
  RotateCcw,
  Wrench,
} from "lucide-react";
import { useGetProjectInventoryQuery } from "@/services/operations/inventory/api";
import { useGetInventoryMovementsQuery } from "@/services/operations/inventoryAPI";
import type { ProjectInventoryItem } from "@/services/operations/inventory/api";
import type { InventoryMovement } from "@/types/inventory";

interface Props {
  projectId: string;
  projectName?: string;
}

const formatCurrency = (value: string | number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(typeof value === "string" ? parseFloat(value) : value);

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const formatDateTime = (iso?: string | null) => {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// ── Stat Card ──────────────────────────────────────────────────────────────────
const StatCard = ({
  icon,
  label,
  value,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  highlight?: boolean;
}) => (
  <div
    className={`relative overflow-hidden rounded-2xl p-4 flex items-center gap-3 transition-all duration-200 hover:-translate-y-0.5 ${
      highlight
        ? "bg-gradient-to-br from-brand-500 to-brand-700 shadow-lg shadow-brand-500/30"
        : "bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-card"
    }`}
  >
    {/* decorative circle */}
    {highlight && (
      <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
    )}
    <div
      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
        highlight
          ? "bg-white/20 text-white"
          : "bg-brand-50 dark:bg-brand-900/30 text-brand-500 dark:text-brand-400"
      }`}
    >
      {icon}
    </div>
    <div className="relative">
      <p
        className={`text-xs font-medium ${
          highlight
            ? "text-brand-100"
            : "text-neutral-500 dark:text-neutral-400"
        }`}
      >
        {label}
      </p>
      <p
        className={`text-xl font-bold leading-tight ${
          highlight ? "text-white" : "text-neutral-900 dark:text-neutral-50"
        }`}
      >
        {value}
      </p>
    </div>
  </div>
);

// ── Inventory Card (Minimalist Modern) ────────────────────────────────────────
const InventoryCard = ({
  item,
}: {
  item: ProjectInventoryItem;
  index: number;
}) => {
  const navigate = useNavigate();
  return (
  <div
    onClick={() => navigate(`/inventory/${item.inventory_id}`)}
    className="group relative bg-white dark:bg-neutral-900 rounded-2xl border-[1px] border-brand-200 dark:border-neutral-600 hover:shadow-lg transition-all duration-300 cursor-pointer">
    <div className="p-5">
      {/* Top row: ID + name + stock status */}
      <div className="flex justify-between items-start mb-3">
        <div className="min-w-0 flex-1 pr-3">
          <h4 className="font-semibold text-neutral-900 dark:text-white truncate">
            {item.inventory_name}
          </h4>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
            {item.inventory_category} · {item.inventory_model_number}
          </p>
        </div>
    
      </div>

      {/* Divider */}
      <div className="border-t border-neutral-100 dark:border-neutral-800 my-3" />

      {/* Meta row */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-neutral-400 dark:text-neutral-500 font-medium">
            PO Number
          </p>
          <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mt-0.5">
            {item.po_number}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-neutral-400 dark:text-neutral-500 font-medium">
            Order Date
          </p>
          <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mt-0.5">
            {formatDate(item.order_date)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-neutral-400 dark:text-neutral-500 font-medium">
            Company
          </p>
          <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mt-0.5 truncate">
            {item.inventory_company_name}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-neutral-400 dark:text-neutral-500 font-medium">
            Seller
          </p>
          <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mt-0.5 truncate">
            {item.inventory_seller_name}
          </p>
        </div>
      </div>

      {/* Bottom row: price + qty + arrow */}
      <div className="flex justify-between items-end">
        <div>
          <p className="text-2xl font-bold text-neutral-900 dark:text-white">
            {formatCurrency(item.total_price)}
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {item.quantity} units @ {formatCurrency(item.unit_price)}/unit
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-xs text-neutral-400 dark:text-neutral-500">
            Stock: {item.inventory_stock}
          </span>
          <button className="text-brand-500 hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-300 transition-colors">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  </div>
  );
};

const MovementSection = ({
  title,
  items,
  icon,
  accentClass,
}: {
  title: string;
  items: InventoryMovement[];
  icon: React.ReactNode;
  accentClass: string;
}) => (
  <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-700 dark:bg-neutral-900">
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className={accentClass}>{icon}</span>
        <h3 className="text-base font-semibold text-neutral-900 dark:text-white">{title}</h3>
      </div>
      <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
        {items.length}
      </span>
    </div>

    {items.length === 0 ? (
      <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
        No {title.toLowerCase()} records for this project.
      </div>
    ) : (
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-700 dark:bg-neutral-800/50"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                  {item.inventory_name || item.inventory_id}
                </p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {item.inventory_category || "Inventory item"}
                </p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
                Qty: {item.quantity}
              </span>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
                  Serial Number
                </p>
                <p className="mt-1 text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  {item.serial_number || "-"}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
                  Date
                </p>
                <p className="mt-1 text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  {formatDateTime(item.created_at)}
                </p>
              </div>
            </div>

            {item.remarks ? (
              <p className="mt-3 text-xs text-neutral-600 dark:text-neutral-400">
                {item.remarks}
              </p>
            ) : null}
          </div>
        ))}
      </div>
    )}
  </div>
);

// ── Main Component ─────────────────────────────────────────────────────────────
const ProjectInventory = ({ projectId }: Props) => {
  const { data, isLoading, isError } = useGetProjectInventoryQuery(projectId);
  const { data: movementsResponse } =
    useGetInventoryMovementsQuery(
      {
        reference_type: "PROJECT",
        reference_id: projectId,
        limit: 100,
        sortBy: "created_at",
        sortOrder: "desc",
      },
      Boolean(projectId),
    );
  const items: ProjectInventoryItem[] = data?.data ?? [];
  const movementItems: InventoryMovement[] = movementsResponse?.data ?? [];
  const repairOutItems = movementItems.filter(
    (item) => item.movement_type === "REPAIR_OUT",
  );
  const repairInItems = movementItems.filter(
    (item) => item.movement_type === "REPAIR_IN",
  );

  // ── Loading skeleton ──
  if (isLoading)
    return (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-20 rounded-2xl bg-neutral-100 dark:bg-neutral-800 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-64 rounded-2xl bg-neutral-100 dark:bg-neutral-800 animate-pulse"
            />
          ))}
        </div>
      </div>
    );

  // ── Error ──
  if (isError)
    return (
      <div className="flex flex-col items-center justify-center h-52 gap-3">
        <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
          <Package className="w-7 h-7 text-red-500" />
        </div>
        <p className="text-sm font-semibold text-red-500">
          Failed to load inventory
        </p>
      </div>
    );

  // ── Empty ──
  if (items.length === 0)
    return (
      <div className="flex flex-col items-center justify-center h-52 gap-3">
        <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center">
          <Box className="w-8 h-8 text-brand-400" />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            No inventory found
          </p>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5">
            No items have been ordered for this project yet.
          </p>
        </div>
      </div>
    );

  const totalAmount = items.reduce(
    (sum, i) => sum + parseFloat(i.total_price),
    0
  );
  const totalQty = items.reduce((sum, i) => sum + Number(i.quantity), 0);
  const uniqueOrders = new Set(items.map((i) => i.order_id)).size;

  return (
    <div className="flex flex-col gap-5">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={<Package size={18} />} label="Total Items" value={items.length} />
        <StatCard icon={<ShoppingCart size={18} />} label="Total Qty" value={totalQty} />
        <StatCard icon={<TrendingUp size={18} />} label="Orders" value={uniqueOrders} />
        <StatCard
          icon={<Wallet size={18} />}
          label="Total Amount"
          value={formatCurrency(totalAmount)}
          highlight
        />
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {items.map((item, i) => (
          <InventoryCard key={item.order_item_id} item={item} index={i} />
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <MovementSection
          title="Repair Out"
          items={repairOutItems}
          icon={<Wrench size={18} />}
          accentClass="text-red-600"
        />
        <MovementSection
          title="Repair In"
          items={repairInItems}
          icon={<RotateCcw size={18} />}
          accentClass="text-emerald-600"
        />
       
      </div>
    </div>
  );
};

export default ProjectInventory;
