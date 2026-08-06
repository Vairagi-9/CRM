import { CalendarDays, IndianRupee, Package, Truck } from "lucide-react";
import type { ComponentType } from "react";
import type { OrderSummary } from "@/services/operations/order/api";
import { formatAmount } from "./utils";

function SummaryCard({
  label,
  value,
  amount,
  helper,
  icon: Icon,
}: {
  label: string;
  value: string;
  amount?: string;
  helper: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-900">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
            {label}
          </p>
          <div className="flex flex-wrap items-baseline gap-2">
            <p className="text-2xl font-semibold text-neutral-900 dark:text-neutral-dark-950">
              {value}
            </p>
            {amount ? (
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xm font-semibold text-neutral-700 dark:bg-neutral-dark-200 dark:text-neutral-dark-900">
                {amount}
              </span>
            ) : null}
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">
            {helper}
          </p>
        </div>
        <div className="rounded-2xl bg-brand-50 p-3 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export default function OrderSummaryCards({
  summary,
  loading,
}: {
  summary?: OrderSummary;
  loading: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Orders"
          value={loading ? "…" : String(summary?.total ?? 0)}
          helper={`${summary?.with_po_number ?? 0} orders with PO number`}
          icon={Package}
        />
        <SummaryCard
          label="Order Value"
          value={loading ? "…" : formatAmount(summary?.total_amount)}
          helper="Total order amount for current filters"
          icon={IndianRupee}
        />
        <SummaryCard
          label="Pending Dispatch"
          value={loading ? "…" : String(summary?.pending_dispatch_count ?? 0)}
          amount={loading ? undefined : formatAmount(summary?.pending_dispatch_amount)}
          helper="Order value still pending dispatch"
          icon={CalendarDays}
        />
        <SummaryCard
          label="Dispatched"
          value={loading ? "…" : String(summary?.with_actual_dispatch_date ?? 0)}
          amount={loading ? undefined : formatAmount(summary?.dispatched_amount)}
          helper="Order value already dispatched"
          icon={Truck}
        />
      </div>
    </div>
  );
}
