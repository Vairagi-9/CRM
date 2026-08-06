/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarRange,
  Columns2,
  Filter,
  LayoutGrid,
  List,
  MoreVertical,
  Receipt,
  Search,
  Target,
  TrendingUp,
} from "lucide-react";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Skeleton from "@/components/common/Skeleton";
import SidePanel from "@/components/common/SidePanel";
import CommonTable, {
  type CommonColumnConfig,
} from "@/components/core/table/CommonTable";
import CommonFilterPanel, {
  type FilterFieldConfig,
  type FilterValues,
} from "@/components/core/table/CommonFilterPanel";
import { useListBoardViewportSync } from "@/hooks/useViewportPrimaryViewSync";
import { useAppSelector } from "@/store/hooks";
import { useNavigate } from "react-router-dom";
import {
  useListSalesTargetsSummaryQuery,
  useGetSalesTargetAchievementQuery,
  useGetSalesTargetInvoicesQuery,
  useGetSalesTargetOrdersQuery,
  type SalesTargetSummary,
} from "@/services/operations/report/api";
import SalesTargetCards from "./SalesTargetCards";
import { TODAY_INPUT_DATE } from "@/components/core/table/CommonFilterPanel";

function SalesTargetsViewMenu({
  view,
  onViewChange,
}: {
  view: "list" | "board";
  onViewChange: (next: "list" | "board") => void;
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
        className="card inline-flex h-11 w-11 items-center justify-center rounded-xl p-0 shadow-sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        title="View options"
      >
        <MoreVertical className="h-5 w-5 text-neutral-700 dark:text-neutral-200" />
      </button>
      {open ? (
        <div
          className="absolute right-0 top-[calc(100%+8px)] z-50 min-w-[170px] rounded-xl border border-neutral-200 bg-white p-1 shadow-lg dark:border-neutral-800 dark:bg-neutral-950"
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
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold ${
                  active
                    ? "bg-brand-600 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900"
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
        </div>
      ) : null}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (v: number | string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(typeof v === "string" ? Number(v) : v);

const fmtPct = (v: number | string) => `${Number(v).toFixed(1)}%`;

const statusTone = (s?: string | null) => {
  if (s === "ahead" || s === "achieved")
    return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20";
  if (s === "behind")
    return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20";
  return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20";
};

const progressTone = (p: number) => {
  if (p >= 100) return "bg-emerald-500";
  if (p >= 75) return "bg-brand-500";
  if (p >= 40) return "bg-amber-500";
  return "bg-rose-500";
};

const normalizeStatus = (v?: string | null) =>
  String(v ?? "on_track")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

const formatDateLabel = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const getPeriodLabel = (summary: SalesTargetSummary) => {
  if (summary.period_type === "week" && summary.week_number)
    return `Week ${summary.week_number}`;
  if (summary.period_type === "month" && summary.month_name)
    return summary.month_name;
  if (summary.period_type === "quarter" && summary.quarter_number)
    return `Quarter ${summary.quarter_number}`;
  return normalizeStatus(summary.period_type);
};

const getTargetLifecycle = (target?: SalesTargetSummary | null) => {
  if (!target) return "unknown";
  if (target.is_expired) return "expired";
  if (target.is_current_period) return "current";
  return "upcoming";
};

const getTargetLifecycleLabel = (target?: SalesTargetSummary | null) => {
  const lifecycle = getTargetLifecycle(target);
  if (lifecycle === "expired") return "Expired";
  if (lifecycle === "current") return "Current";
  if (lifecycle === "upcoming") return "Upcoming";
  return "Unknown";
};

const cardSurface =
  "rounded-[28px] p-1 shadow-sm dark:border-neutral-800";

const reportToolbarSecondaryButtonClass =
  "h-11 rounded-xl border-[1px] border-brand-600 dark:border-brand-600 dark:text-brand-600 px-[14px] py-[11px] text-sm font-semibold text-amber-700 shadow-sm transition-colors";

const profileLinkClass =
  "inline-flex max-w-full items-center truncate text-left text-[13px] font-medium text-brand-600 decoration-brand-500 decoration-2 underline-offset-4 transition-colors hover:text-brand-700 hover:underline dark:text-brand-400 dark:hover:text-brand-300";

const makeAsyncOptionsLoader =
  (options: Array<{ label: string; value: string }>) =>
  async (inputValue: string) => {
    const term = inputValue.trim().toLowerCase();
    if (!term) return options;
    return options.filter(
      (option) =>
        option.value.toLowerCase() === term ||
        option.label.toLowerCase().includes(term) ||
        option.value.toLowerCase().includes(term),
    );
  };

const reportFilterFields: FilterFieldConfig[] = [
  {
    key: "period_type",
    label: "Period Type",
    type: "select",
    options: [
      { label: "All Periods", value: "all" },
      { label: "Weekly", value: "week" },
      { label: "Monthly", value: "month" },
      { label: "Quarterly", value: "quarter" },
      { label: "Yearly", value: "year" },
    ],
    asyncLoadOptions: makeAsyncOptionsLoader([
      { label: "All Periods", value: "all" },
      { label: "Weekly", value: "week" },
      { label: "Monthly", value: "month" },
      { label: "Quarterly", value: "quarter" },
      { label: "Yearly", value: "year" },
    ]),
  },
  {
    key: "quarter_number",
    label: "Quarter",
    type: "select",
    options: [
      { label: "All Quarters", value: "all" },
      { label: "Q1 (Apr-Jun)", value: "1" },
      { label: "Q2 (Jul-Sep)", value: "2" },
      { label: "Q3 (Oct-Dec)", value: "3" },
      { label: "Q4 (Jan-Mar)", value: "4" },
    ],
    asyncLoadOptions: makeAsyncOptionsLoader([
      { label: "All Quarters", value: "all" },
      { label: "Q1 (Apr-Jun)", value: "1" },
      { label: "Q2 (Jul-Sep)", value: "2" },
      { label: "Q3 (Oct-Dec)", value: "3" },
      { label: "Q4 (Jan-Mar)", value: "4" },
    ]),
  },
  {
    key: "month_number",
    label: "Month",
    type: "select",
    options: [
      { label: "All Months", value: "all" },
      { label: "January", value: "1" },
      { label: "February", value: "2" },
      { label: "March", value: "3" },
      { label: "April", value: "4" },
      { label: "May", value: "5" },
      { label: "June", value: "6" },
      { label: "July", value: "7" },
      { label: "August", value: "8" },
      { label: "September", value: "9" },
      { label: "October", value: "10" },
      { label: "November", value: "11" },
      { label: "December", value: "12" },
    ],
    asyncLoadOptions: makeAsyncOptionsLoader([
      { label: "All Months", value: "all" },
      { label: "January", value: "1" },
      { label: "February", value: "2" },
      { label: "March", value: "3" },
      { label: "April", value: "4" },
      { label: "May", value: "5" },
      { label: "June", value: "6" },
      { label: "July", value: "7" },
      { label: "August", value: "8" },
      { label: "September", value: "9" },
      { label: "October", value: "10" },
      { label: "November", value: "11" },
      { label: "December", value: "12" },
    ]),
  },
  {
    key: "status",
    label: "Status",
    type: "select",
    options: [
      { label: "All Statuses", value: "all" },
      { label: "Achieved", value: "achieved" },
      { label: "Ahead", value: "ahead" },
      { label: "Behind", value: "behind" },
    ],
    asyncLoadOptions: makeAsyncOptionsLoader([
      { label: "All Statuses", value: "all" },
      { label: "Achieved", value: "achieved" },
      { label: "Ahead", value: "ahead" },
      { label: "Behind", value: "behind" },
    ]),
  },
  {
    key: "lifecycle",
    label: "Lifecycle",
    type: "select",
    options: [
      { label: "All", value: "all" },
      { label: "Current", value: "current" },
      { label: "Upcoming", value: "upcoming" },
      { label: "Expired", value: "expired" },
    ],
    asyncLoadOptions: makeAsyncOptionsLoader([
      { label: "All", value: "all" },
      { label: "Current", value: "current" },
      { label: "Upcoming", value: "upcoming" },
      { label: "Expired", value: "expired" },
    ]),
  },
  {
    key: "start_date_from",
    label: "Start Date From",
    type: "date",
    max: () => TODAY_INPUT_DATE,
  },
  {
    key: "start_date_to",
    label: "Start Date To",
    type: "date",
    min: (filters) => filters.start_date_from || undefined,
    max: () => TODAY_INPUT_DATE,
  },
];

const USER_TARGETS_ENTITY_KEY = "userSalesTargets";

const getReportColumnsVisibilityKey = (entityKey: string) =>
  `${entityKey}TableColumns`;

const getReportColumnOrderKey = (entityKey: string) =>
  `${entityKey}TableColumnOrder`;

const getRestoredReportColumns = (
  entityKey: string,
  baseColumns: CommonColumnConfig[],
) => {
  let nextColumns = baseColumns.map((column) => ({ ...column }));

  try {
    const savedVisibility = localStorage.getItem(
      getReportColumnsVisibilityKey(entityKey),
    );
    if (savedVisibility) {
      const parsed: { field: string; visible: boolean }[] =
        JSON.parse(savedVisibility);
      nextColumns = nextColumns.map((column) => {
        const savedColumn = parsed.find((item) => item.field === column.field);
        return savedColumn
          ? { ...column, visible: savedColumn.visible }
          : column;
      });
    }
  } catch {
    // Ignore corrupted local storage and fall back to defaults.
  }

  try {
    const savedOrder = localStorage.getItem(getReportColumnOrderKey(entityKey));
    if (savedOrder) {
      const order: string[] = JSON.parse(savedOrder);
      nextColumns = [...nextColumns].sort((a, b) => {
        const aIndex = order.indexOf(a.field);
        const bIndex = order.indexOf(b.field);
        if (aIndex === -1 && bIndex === -1) return 0;
        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;
        return aIndex - bIndex;
      });
    }
  } catch {
    // Ignore corrupted local storage and fall back to defaults.
  }

  return nextColumns;
};

function MetricCard({
  label,
  value,
  tone = "neutral",
  subValue,
  subLabel,
}: {
  label: string;
  value: string;
  tone?: "neutral" | "success" | "warning";
  subValue?: number;
  subLabel?: string;
}) {
  const valueClass =
    tone === "success"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "warning"
        ? "text-amber-700 dark:text-amber-300"
        : "text-neutral-900 dark:text-white";

  const shellClass =
    tone === "warning"
      ? "border-amber-200 bg-amber-50/80 dark:border-amber-500/20 dark:bg-amber-500/10"
      : "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950";

  return (
    <div className={`min-w-0 rounded-[24px] border p-5 shadow-sm ${shellClass}`}>
      <p className="break-words text-xs font-semibold uppercase leading-relaxed tracking-[0.18em] text-neutral-400">
        {label}
      </p>
      <div className="mt-3 flex min-w-0 flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:items-end min-[420px]:justify-between">
        <p className={`min-w-0 break-words text-xl font-semibold sm:text-2xl ${valueClass}`}>
          {value}
        </p>
        {subValue !== undefined && subLabel ? (
          <div className="max-w-full rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            {subValue} {subLabel}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ReportTableSkeleton({
  columns = 9,
  rows = 8,
}: {
  columns?: number;
  rows?: number;
}) {
  return (
    <div className="overflow-hidden rounded-[28px] border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      <div
        className="grid gap-3 border-b border-neutral-200 px-4 py-4 dark:border-neutral-800"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: columns }).map((_, index) => (
          <Skeleton key={`header-${index}`} className="h-4 rounded-md" />
        ))}
      </div>
      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={`row-${rowIndex}`}
            className="grid gap-3 px-4 py-4"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((__, cellIndex) => (
              <Skeleton key={`cell-${rowIndex}-${cellIndex}`} className="h-5 rounded-md" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

const getInvoiceStatusTone = (status?: string | null) => {
  if (status === "paid") return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20";
  if (status === "partially_paid") return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20";
  return "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-500/10 dark:text-slate-300 dark:border-slate-500/20";
};

const normalizeInvoiceStatus = (value?: string | null) => {
  if (value === "paid") return "Paid";
  if (value === "partially_paid") return "Unpaid";
  return "Draft";
};

// ─── Achievement Panel ────────────────────────────────────────────────────────

function AchievementPanel({
  targetId,
  open,
  onClose,
}: {
  targetId?: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { data, isLoading } = useGetSalesTargetAchievementQuery(
    targetId ?? undefined,
  );
  const { data: invData, isLoading: invLoading } =
    useGetSalesTargetInvoicesQuery(targetId ?? undefined);
  const { data: ordData, isLoading: ordLoading } =
    useGetSalesTargetOrdersQuery(targetId ?? undefined);

  const raw = data?.data as any;
  const ach = raw
    ? raw.summary
      ? {
        report_name: raw.target?.report_name ?? "",
        start_date: raw.target?.start_date ?? null,
        end_date: raw.target?.end_date ?? null,
        target_amount: raw.target?.target_amount ?? 0,
        achieved_amount: raw.summary.achieved_amount,
        remaining_amount: raw.summary.remaining_amount,
        achievement_percent: raw.summary.achievement_percent,
        status: raw.summary.status,
      }
      : raw
    : null;

  const invRaw = invData?.data as any;
  const invArr =
    invRaw && !Array.isArray(invRaw) && "invoices" in invRaw
      ? invRaw.invoices
      : invRaw;
  const invoices: any[] = Array.isArray(invArr) ? invArr : [];
  const ordRaw = ordData?.data as any;
  const ordArr =
    ordRaw && !Array.isArray(ordRaw) && "orders" in ordRaw
      ? ordRaw.orders
      : ordRaw;
  const orders: any[] = Array.isArray(ordArr) ? ordArr : [];

  return (
    <SidePanel open={open} onClose={onClose} title="Target Achievement">
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : !ach ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
          No achievement data available.
        </div>
      ) : (
        <div className="space-y-5">
          {/* Summary card */}
          <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">
              {ach.report_name}
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <span className="text-2xl font-semibold text-neutral-900 dark:text-white">
                {fmt(ach.achieved_amount)}
              </span>
              <span className="pb-0.5 text-sm text-neutral-500 dark:text-neutral-400">
                / {fmt(ach.target_amount)}
              </span>
            </div>
            <div className="mt-4">
              <div className="mb-2 flex justify-between text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                <span>Progress</span>
                <span>{fmtPct(ach.achievement_percent)}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                <div
                  className={`h-full rounded-full ${progressTone(Number(ach.achievement_percent))}`}
                  style={{
                    width: `${Math.min(100, Math.max(0, Number(ach.achievement_percent)))}%`,
                  }}
                />
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Remaining
                </p>
                <p className="mt-1 text-base font-semibold text-neutral-900 dark:text-white">
                  {fmt(ach.remaining_amount)}
                </p>
              </div>
              <div className="rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Status
                </p>
                <p className="mt-1 text-base font-semibold text-neutral-900 dark:text-white">
                  {normalizeStatus(ach.status)}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Period
                </p>
                <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-white">
                  {ach.start_date} → {ach.end_date}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-neutral-400" />
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">
                Contributing Orders
              </p>
            </div>
            {ordLoading ? (
              <div className="mt-3 space-y-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-10 rounded-xl" />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
                No orders linked yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="flex cursor-pointer items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 transition-colors hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800"
                    onClick={() => navigate(`/order/${order.id}`)}
                  >
                    <div>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                        {order.po_number ?? order.id?.slice(0, 8)}
                      </p>
                      {order.project_name && (
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          {order.project_name}
                        </p>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                      {fmt(order.total_order_amount ?? 0)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Invoices */}
          <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-neutral-400" />
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">
                Contributing Invoices
              </p>
            </div>
            {invLoading ? (
              <div className="mt-3 space-y-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-10 rounded-xl" />
                ))}
              </div>
            ) : invoices.length === 0 ? (
              <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
                No invoices linked yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex cursor-pointer items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 transition-colors hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800"
                    onClick={() => navigate(`/invoices/${inv.id}/pdf`)}
                  >
                    <div>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                        {inv.pi_number ??
                          inv.invoice_number ??
                          inv.id?.slice(0, 8)}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                        Remaining {fmtPct(inv.remaining_percent ?? 0)}
                      </p>
                    </div>
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getInvoiceStatusTone(inv.status)}`}>
                      {normalizeInvoiceStatus(inv.status)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </SidePanel>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function UserSalesTargetPage() {
  const navigate = useNavigate();
  const currentUserId = useAppSelector((s) => s.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((s) => s.auth.user?.role ?? null);
  const permissions = useAppSelector(
    (s) => s.auth.permissions ?? s.auth.user?.permissions ?? [],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<"list" | "board">("list");
  useListBoardViewportSync(setView);
  const [filters, setFilters] = useState<FilterValues>({
    period_type: "all",
    status: "all",
    lifecycle: "all",
    quarter_number: "all",
    month_number: "all",
    start_date_from: "",
    start_date_to: "",
  });
  const columnPanelRef = useRef<{ openPanel: () => void } | null>(null);

  const hasAccess =
    permissions?.includes("report:read:own") ||
    permissions?.includes("report:read:team") ||
    permissions?.includes("report:read:company") ||
    permissions?.includes("*");

  const isOwnTargetUser =
    currentUserRole === "user" || permissions?.includes("report:read:own");

  const { data, isLoading } = useListSalesTargetsSummaryQuery(
    {
      ...(isOwnTargetUser
        ? {}
        : currentUserId
          ? { assigned_to_user_id: currentUserId }
          : {}),
      ...(filters.period_type !== "all" ? { period_type: filters.period_type as string } : {}),
      ...(filters.status !== "all" ? { status: filters.status as string } : {}),
      ...(filters.quarter_number !== "all" ? { quarter_number: Number(filters.quarter_number) } : {}),
      ...(filters.month_number !== "all" ? { month_number: Number(filters.month_number) } : {}),
      ...(filters.start_date_from ? { start_date_from: filters.start_date_from as string } : {}),
      ...(filters.start_date_to ? { start_date_to: filters.start_date_to as string } : {}),
      page,
      limit: pageSize,
    },
    Boolean(hasAccess && currentUserId),
  );

  const pagination = data?.meta?.pagination;

  const myTargets = useMemo(
    () =>
      (data?.data ?? []).filter(
        (s) =>
          (s as any).assigned_to_user_id === currentUserId ||
          s.assigned_user?.id === currentUserId,
      ),
    [currentUserId, data?.data],
  );

  const filteredTargets = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return myTargets.filter((target) => {
      const matchesSearch =
        !query ||
        [
          target.report_name,
          target.report_year,
          target.assigned_to_name,
          target.assigned_to_email,
          target.assigned_by_name,
          target.assigned_by_email,
          normalizeStatus(target.status),
          target.start_date,
          target.end_date,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const matchesLifecycle =
        filters.lifecycle === "all" ||
        getTargetLifecycle(target) === String(filters.lifecycle).toLowerCase();

      return matchesSearch && matchesLifecycle;
    });
  }, [filters.lifecycle, myTargets, searchTerm]);

  useEffect(() => {
    setPage(1);
  }, [filters, searchTerm, pageSize]);

  const effectiveTargets = useMemo(() => {
    const hasCoveringParent = (target: SalesTargetSummary) => {
      if (target.parent_id) return true;
      const periodType = String(target.period_type ?? "").toLowerCase();
      const expectedParent =
        periodType === "quarter"
          ? "year"
          : periodType === "month"
            ? "quarter"
            : periodType === "week"
              ? "month"
              : null;
      if (!expectedParent) return false;

      return filteredTargets.some((parent) => {
        if (String(parent.period_type ?? "").toLowerCase() !== expectedParent) return false;
        if (String(parent.assigned_to_user_id ?? "") !== String(target.assigned_to_user_id ?? "")) return false;
        if (String(parent.report_year ?? "") !== String(target.report_year ?? "")) return false;
        if (!parent.start_date || !parent.end_date || !target.start_date || !target.end_date) return false;
        if (target.start_date < parent.start_date || target.end_date > parent.end_date) return false;
        if (
          periodType === "month" &&
          target.quarter_number != null &&
          Number(parent.quarter_number ?? 0) !== Number(target.quarter_number)
        ) {
          return false;
        }
        return true;
      });
    };

    return filteredTargets.filter((item) => !hasCoveringParent(item));
  }, [filteredTargets]);

  const totalTarget = effectiveTargets.reduce(
    (s, r) => s + Number(r.target_amount),
    0,
  );
  const totalAchieved = effectiveTargets.reduce(
    (s, r) => s + Number(r.achieved_amount),
    0,
  );
  const totalBilled = effectiveTargets.reduce(
    (s, r) => s + Number(r.billed_amount ?? 0),
    0,
  );
  const totalRemaining = effectiveTargets.reduce(
    (s, r) => s + Number(r.remaining_amount),
    0,
  );
  const avgPct = effectiveTargets.length
    ? effectiveTargets.reduce((s, r) => s + Number(r.achievement_percent), 0) /
    effectiveTargets.length
    : 0;

  const baseTargetColumns = useMemo<CommonColumnConfig[]>(
    () => [
      {
        field: "report_name",
        headerName: "Report Name",
        visible: true,
        minWidth: 280,
        pinned: "left",
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => {
          if (!data) return "—";
          return (
            <div className="flex min-w-0 items-center gap-2 py-2 text-[13px] text-neutral-700 dark:text-neutral-200">

              <span className="text-neutral-900 dark:text-neutral-100">
                {data.report_name || "—"}
              </span>
            </div>
          );
        },
      },
      {
        field: "report_year",
        headerName: "Report Year",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: string }) => (
          <div className="flex min-w-0 items-center gap-2 py-2 text-[13px] text-neutral-700 dark:text-neutral-200">

            <span className="text-neutral-700 dark:text-neutral-200">
              {value || "—"}
            </span>
          </div>

        ),
      },
      {
        field: "period_type",
        headerName: "Period",
        visible: true,
        minWidth: 130,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => (
          <div className="flex flex-col gap-1">
            <span className="inline-flex  px-2.5 py-1">
              {data ? getPeriodLabel(data) : "—"}
            </span>
            {data ? (
              <span className="text-neutral-500 dark:text-neutral-400">
                {getTargetLifecycleLabel(data)}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        field: "timeline",
        headerName: "Timeline",
        visible: true,
        minWidth: 210,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => (
          <div className="flex min-w-0 items-center gap-2 py-2 text-neutral-700 dark:text-neutral-200">
            <CalendarRange className="h-4 w-4 shrink-0 text-neutral-400" />
            <span className="truncate">
              {formatDateLabel(data?.start_date)} -{" "}
              {formatDateLabel(data?.end_date)}
            </span>
          </div>
        ),
      },
      {
        field: "target_amount",
        headerName: "Target Amount",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: number }) => (
          <div className="flex min-w-0 items-center gap-2 py-2 text-neutral-700 dark:text-neutral-200">
            <span className="text-neutral-900 text-center dark:text-neutral-100">
              {fmt(value ?? 0)}
            </span>
          </div>
        ),
      },
      {
        field: "achieved_amount",
        headerName: "Achieved",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: number }) => (
          <div className="flex min-w-0 items-center gap-2 py-2 text-[13px] text-neutral-700 dark:text-neutral-200">

            <span className="text-emerald-600 dark:text-emerald-400">
              {fmt(value ?? 0)}
            </span>
          </div>
        ),
      },
      {
        field: "remaining_amount",
        headerName: "Remaining",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: number }) => (
          <div className="flex min-w-0 items-center gap-2 py-2 text-[13px] text-neutral-700 dark:text-neutral-200">

            <span className="font-semibold text-amber-600 dark:text-amber-400">
              {fmt(value ?? 0)}
            </span>
          </div>

        ),
      },
      {
        field: "achievement_percent",
        headerName: "Progress",
        visible: true,
        minWidth: 260,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => {
          const percent = Number(data?.achievement_percent ?? 0);
          return (
            <div className="min-w-0 py-2">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="flex gap-2 text-neutral-900 dark:text-neutral-100">

                  {fmtPct(percent)}   <span> {fmt(data?.achieved_amount ?? 0)}</span>
                </span>

                <span
                  className={`inline-flex h-[2rem] min-w-[76px] items-center justify-center rounded-md border px-3 leading-none  ${statusTone(data?.status)}`}
                >
                  {normalizeStatus(data?.status)}
                </span>
              </div>


            </div>
          );
        },
      },
      {
        field: "assigned_by_name",
        headerName: "Assigned By",
        visible: true,
        minWidth: 180,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => {
          const assignedById = data?.assigned_by_user_id;
          const assignedByLabel = data?.assigned_by_name ?? "—";

          return (
            <div className="flex min-w-0 flex-col py-2">
              {assignedById && assignedByLabel !== "—" ? (
                <button
                  type="button"
                  className={profileLinkClass}
                  onClick={() => navigate(`/profile?userId=${assignedById}`)}
                >
                  {assignedByLabel}
                </button>
              ) : (
                <span className="truncate text-neutral-900 dark:text-neutral-100">
                  {assignedByLabel}
                </span>
              )}
            </div>
          );
        },
      },
      {
        field: "actions",
        headerName: "Actions",
        visible: true,
        minWidth: 220,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => (
          <div className="flex items-center py-2">
            <Button
              type="button"
              variant="secondary"
              className="h-9 rounded-lg px-3 text-xs"
              data-no-row-click="true"
              onClick={() => data?.id && setSelectedId(data.id)}
            >
              <TrendingUp className="h-4 w-4" />
              View Achievement
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        ),
      },
    ],
    [navigate],
  );
  const [targetColumns, setTargetColumns] = useState<CommonColumnConfig[]>(() =>
    getRestoredReportColumns(USER_TARGETS_ENTITY_KEY, baseTargetColumns),
  );

  useEffect(() => {
    setTargetColumns(
      getRestoredReportColumns(USER_TARGETS_ENTITY_KEY, baseTargetColumns),
    );
  }, [baseTargetColumns]);

  const handleTargetColumnsChange = (nextColumns: CommonColumnConfig[]) => {
    setTargetColumns(nextColumns);
    const visibilityToSave = nextColumns.map((column) => ({
      field: column.field,
      visible: column.visible,
    }));
    localStorage.setItem(
      getReportColumnsVisibilityKey(USER_TARGETS_ENTITY_KEY),
      JSON.stringify(visibilityToSave),
    );
  };

  const handleResetTargetColumns = () => {
    localStorage.removeItem(
      getReportColumnsVisibilityKey(USER_TARGETS_ENTITY_KEY),
    );
    localStorage.removeItem(getReportColumnOrderKey(USER_TARGETS_ENTITY_KEY));
    setTargetColumns(baseTargetColumns);
  };

  if (!hasAccess) {
    return (
      <div className="min-h-full pb-4 md:pb-6">
        <div className="rounded-[28px] border border-dashed border-neutral-300 bg-white p-10 text-center shadow-sm dark:border-neutral-700 dark:bg-neutral-950">
          <p className="text-lg font-semibold text-neutral-900 dark:text-white">
            Access Restricted
          </p>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
            You don't have permission to view sales targets.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full max-h-full min-h-0 flex-col gap-6 overflow-hidden">

      {/* Summary Cards */}
      {isLoading ? (
        <div className="grid shrink-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-[24px]" />
          ))}
        </div>
      ) : filteredTargets.length > 0 ? (
        <div className="grid shrink-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          <MetricCard label="Total Target" value={fmt(totalTarget)} />
          <MetricCard
            label="Total Achieved"
            value={fmt(totalAchieved)}
            tone="success"
            subValue={effectiveTargets.reduce((s, r) => s + Number(r.order_count ?? 0), 0)}
            subLabel="orders"
          />
          <MetricCard
            label="Total Remaining"
            value={fmt(totalRemaining)}
            tone="warning"
          />
          <MetricCard label="Avg. Achievement" value={fmtPct(avgPct)} />
          <MetricCard
            label="Total Billed"
            value={fmt(totalBilled)}
            tone="success"
            subValue={effectiveTargets.reduce((s, r) => s + Number(r.invoice_count ?? 0), 0)}
            subLabel="invoices"
          />
          <div className="min-w-0 rounded-2xl border border-neutral-200 bg-white/80 p-4 dark:border-neutral-800 dark:bg-neutral-950/80">
            <p className="break-words text-xs font-semibold uppercase leading-relaxed tracking-[0.18em] text-neutral-400">
              Assigned Targets
            </p>
            <p className="mt-2 min-w-0 break-words text-xl font-semibold text-neutral-900 dark:text-white sm:text-2xl">
              {filteredTargets.length}
            </p>
          </div>
        </div>
      ) : null}

      {/* Target Cards */}
      <section className="flex min-h-0 flex-1 flex-col">
        <div className="mb-4 flex shrink-0 flex-col gap-4">


          <div className={`${cardSurface} `}>
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <Input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by target name, year, date, or status"
                startIcon={<Search className="h-4 w-4" />}
                className="h-11 rounded-xl"
                divClassName="w-full xl:max-w-[520px] dark:bg-neutral-900"
              />
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  className={reportToolbarSecondaryButtonClass}
                  onClick={() => setFiltersOpen(true)}
                >
                  <Filter className="h-4 w-4" />
                  Filter
                </Button>
                {view === "list" ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className={reportToolbarSecondaryButtonClass}
                    onClick={() => columnPanelRef.current?.openPanel()}
                  >
                    <Columns2 className="h-4 w-4" />
                    Columns
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-500 dark:text-neutral-400">

              {(searchTerm ||
                filters.period_type !== "all" ||
                filters.status !== "all" ||
                filters.lifecycle !== "all" ||
                filters.quarter_number !== "all" ||
                filters.month_number !== "all" ||
                filters.start_date_from ||
                filters.start_date_to) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm("");
                      setFilters({
                        period_type: "all",
                        status: "all",
                        lifecycle: "all",
                        quarter_number: "all",
                        month_number: "all",
                        start_date_from: "",
                        start_date_to: "",
                      });
                      setPage(1);
                    }}
                    className="text-sm font-semibold text-brand-600 transition-colors hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200"
                  >
                    Clear filters
                  </button>
                )}
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="min-h-0 flex-1">
            <ReportTableSkeleton columns={9} rows={8} />
          </div>
        ) : myTargets.length === 0 ? (
          <div className={`${cardSurface} border-dashed p-10 text-center`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
              <Target className="h-6 w-6" />
            </div>
            <p className="mt-4 text-lg font-semibold text-neutral-900 dark:text-white">
              No targets assigned yet
            </p>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              Your manager will assign weekly sales targets to you.
            </p>
          </div>
        ) : filteredTargets.length === 0 ? (
          <div className={`${cardSurface} border-dashed p-10 text-center`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500 dark:bg-neutral-900 dark:text-neutral-300">
              <Search className="h-6 w-6" />
            </div>
            <p className="mt-4 text-lg font-semibold text-neutral-900 dark:text-white">
              No targets match these filters
            </p>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              Try a different search term or clear the filters to view all your
              assigned targets.
            </p>
          </div>
        ) : (
          <div
            className={`${cardSurface} flex min-h-0 flex-1 flex-col overflow-hidden p-1`}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 p-3">
              <div className="hidden sm:flex items-center gap-1 card rounded-xl p-1 shadow-sm" dir="ltr">
                <button
                  type="button"
                  className={`h-9 rounded-lg px-3 font-semibold transition-colors ${
                    view === "list"
                      ? "bg-brand-600 text-white"
                      : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900"
                  }`}
                  onClick={() => setView("list")}
                  title="List view"
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className={`h-9 rounded-lg px-3 font-semibold transition-colors ${
                    view === "board"
                      ? "bg-brand-600 text-white"
                      : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900"
                  }`}
                  onClick={() => setView("board")}
                  title="Board view"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>
              <SalesTargetsViewMenu view={view} onViewChange={setView} />
            </div>

            {view === "board" ? (
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <SalesTargetCards
                targets={filteredTargets}
                loading={isLoading}
                columns={targetColumns}
                page={page}
                pageSize={pageSize}
                total={pagination?.total ?? filteredTargets.length}
                totalPages={pagination?.totalPages ?? 1}
                onPageChange={(nextPage: number, nextPageSize: number) => {
                  setPage(nextPage);
                  setPageSize(nextPageSize);
                }}
                onRowClick={(target) => target?.id && setSelectedId(target.id)}
                entityKey={USER_TARGETS_ENTITY_KEY}
              />
              </div>
            ) : (
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <CommonTable
                entityKey={USER_TARGETS_ENTITY_KEY}
                columns={targetColumns}
                defaultColumns={baseTargetColumns}
                data={filteredTargets}
                loading={isLoading}
                gridOptions={{ defaultColDef: { suppressMenu: true } }}
                page={page}
                pageSize={pageSize}
                total={pagination?.total ?? filteredTargets.length}
                totalPages={pagination?.totalPages ?? 1}
                onPageChange={(nextPage: number, nextPageSize: number) => {
                  setPage(nextPage);
                  setPageSize(nextPageSize);
                }}
                getRowId={(params: { data?: SalesTargetSummary }) =>
                  params.data?.id ?? ""
                }
                refColumnPanel={columnPanelRef}
                onColumnsChange={handleTargetColumnsChange}
                onResetColumns={handleResetTargetColumns}
              />
              </div>
            )}
          </div>
        )}
      </section>

      <CommonFilterPanel
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filterFields={reportFilterFields}
        filters={filters}
        onFiltersChange={setFilters}
        onApplyFilters={() => setPage(1)}
        onClearFilters={() =>
          setFilters({ period_type: "all", status: "all", lifecycle: "all", quarter_number: "all", month_number: "all", start_date_from: "", start_date_to: "" })
        }
        entityKey={USER_TARGETS_ENTITY_KEY}
        title="Report Filters"
        defaultFilters={{ period_type: "all", status: "all", lifecycle: "all", quarter_number: "all", month_number: "all", start_date_from: "", start_date_to: "" }}
      />

      <AchievementPanel
        targetId={selectedId}
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}
