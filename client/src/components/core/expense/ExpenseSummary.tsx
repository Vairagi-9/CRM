import React from "react";
import type { ExpenseItem } from "./expense.types";

interface ExpenseSummaryProps {
  items: ExpenseItem[];
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  accent: string;
  subtext?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, accent, subtext }) => (
  <div className={`min-w-0 rounded-xl border p-2.5 transition-all md:rounded-2xl md:p-4 ${accent}`}>
    <div className="mb-1 flex items-start justify-between gap-2 md:mb-3">
      <p className="min-w-0 text-[10px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-600 sm:text-xs">
        {label}
      </p>
      <div className="flex-shrink-0 scale-90 md:scale-100">{icon}</div>
    </div>
    <p className="min-w-0 break-words text-lg font-bold leading-tight text-neutral-900 dark:text-neutral-dark-950 sm:text-xl lg:text-2xl">
      {value}
    </p>
    {subtext && (
      <p className="mt-0.5 text-[10px] text-neutral-400 dark:text-neutral-dark-500 sm:text-xs md:mt-1">
        {subtext}
      </p>
    )}
  </div>
);

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const toAmount = (value: unknown) => {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
};

const isFoodCountMode = (item: ExpenseItem) =>
  item.snacks_count != null || item.lunch_count != null || item.dinner_count != null;

const getClaimedAmount = (item: ExpenseItem) => {
  if (isFoodCountMode(item)) {
    return toAmount(item.amount ?? item.total);
  }

  const isFoodCategory =
    String(item.category ?? "").toLowerCase() === "food" ||
    String(item.category ?? "").toLowerCase() === "meals";
  const hasFoodAmounts =
    item.snacks != null || item.lunch != null || item.dinner != null || item.lunch_dinner != null;
  if (isFoodCategory && hasFoodAmounts) {
    const snacks = toAmount(item.snacks);
    const lunch = toAmount(item.lunch ?? item.lunch_dinner);
    const dinner = toAmount(item.dinner);
    return snacks + lunch + dinner;
  }

  return toAmount(item.amount);
};

const ExpenseSummary: React.FC<ExpenseSummaryProps> = ({ items }) => {
  const total = items.reduce((sum, item) => sum + getClaimedAmount(item), 0);
  const approved = items
    .filter((item) => item.status === "approved")
    .reduce((sum, item) => sum + toAmount(item.approved_amount ?? getClaimedAmount(item)), 0);
  const pending = items
    .filter((item) => item.status === "pending")
    .reduce((sum, item) => sum + getClaimedAmount(item), 0);
  const rejected = items.reduce((sum, item) => {
    if (item.status === "rejected") {
      return sum + getClaimedAmount(item);
    }

    const itemAmount = getClaimedAmount(item);
    const approvedAmount = toAmount(item.approved_amount);
    if (item.status === "approved" && item.approved_amount != null && approvedAmount < itemAmount) {
      return sum + (itemAmount - approvedAmount);
    }

    return sum;
  }, 0);
  const approvedCount = items.filter((i) => i.status === "approved").length;
  const rejectedCount = items.filter(
    (item) =>
      item.status === "rejected" ||
      (item.status === "approved" &&
        item.approved_amount != null &&
        toAmount(item.approved_amount) < toAmount(item.amount)),
  ).length;

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-card dark:border-neutral-dark-300 dark:bg-neutral-900 md:rounded-2xl">
      <div className="border-b border-neutral-100 bg-gradient-to-r from-neutral-50 to-neutral-100 px-3 py-2 dark:border-neutral-dark-300 dark:from-neutral-900 dark:to-neutral-900 md:px-5 md:py-3 lg:px-6 lg:py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-600 shadow-sm dark:bg-neutral-dark-400 md:h-8 md:w-8">
            <svg
              className="h-3.5 w-3.5 text-white md:h-4 md:w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
          <div>
            <h2 className="text-xs font-bold text-neutral-900 dark:text-neutral-dark-950 md:text-sm">Summary</h2>
            <p className="hidden text-xs text-neutral-500 dark:text-neutral-dark-600 sm:block">
              Auto-calculated from expense items
            </p>
          </div>
        </div>
      </div>

      <div className="w-full min-w-0 px-2 py-2.5 sm:px-3 sm:py-3 md:px-6 md:py-5">
        <div className="grid w-full min-w-0 grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5 md:gap-3">
          <StatCard
            label="Total Amount"
            value={fmt(total)}
            accent="border-neutral-200 bg-neutral-50 dark:border-neutral-dark-300 dark:bg-neutral-900"
            subtext={`${items.length} item${items.length !== 1 ? "s" : ""}`}
            icon={
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-neutral-200 dark:bg-neutral-dark-300 sm:h-7 sm:w-7">
                <svg
                  className="h-3 w-3 text-neutral-600 dark:text-neutral-dark-800 sm:h-3.5 sm:w-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                  />
                </svg>
              </div>
            }
          />

          <StatCard
            label="Approved"
            value={fmt(approved)}
            accent="border-success-100 bg-success-50 dark:border-success-dark-100 dark:bg-success-dark-50/20"
            subtext={`${approvedCount} approved`}
            icon={
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-success-100 dark:bg-success-dark-100 sm:h-7 sm:w-7">
                <svg
                  className="h-3 w-3 text-success-600 dark:text-success-dark-600 sm:h-3.5 sm:w-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            }
          />

          <StatCard
            label="Pending"
            value={fmt(pending)}
            accent="border-warning-100 bg-warning-50 dark:border-warning-dark-100 dark:bg-warning-dark-50/20"
            subtext="awaiting review"
            icon={
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-warning-100 dark:bg-warning-dark-100 sm:h-7 sm:w-7">
                <svg
                  className="h-3 w-3 text-warning-600 dark:text-warning-dark-600 sm:h-3.5 sm:w-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            }
          />

          {rejected > 0 && (
            <StatCard
              label="Rejected"
              value={fmt(rejected)}
              accent="border-error-100 bg-error-50 dark:border-error-dark-100 dark:bg-error-dark-50/20"
              subtext={`${rejectedCount} item${rejectedCount !== 1 ? "s" : ""} impacted`}
              icon={
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-error-100 dark:bg-error-dark-100 sm:h-7 sm:w-7">
                  <svg
                    className="h-3 w-3 text-error-600 dark:text-error-dark-500 sm:h-3.5 sm:w-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ExpenseSummary;
