import React, { useMemo } from "react";
import ExpenseItemCard from "./ExpenseItemCard";
import ExpenseSummary from "./ExpenseSummary";
import type { Expense, ExpenseItem } from "./expense.types";
import { useExpense } from "@/services/operations/expenseAPI";
import { deriveExpenseStatus } from "./expenseStatus";

interface SubmittedExpenseDetailModalProps {
  expenseId: string | null;
  summaryExpense?: Expense | null;
  onClose: () => void;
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

const noop = () => {};

const SubmittedExpenseDetailModal: React.FC<SubmittedExpenseDetailModalProps> = ({
  expenseId,
  summaryExpense,
  onClose,
}) => {
  const { data: expense, isLoading, isError } = useExpense(expenseId ?? "");
  const displayExpense = expense ?? summaryExpense ?? null;
  const displayStatus = displayExpense ? deriveExpenseStatus(displayExpense) : "submitted";

  const readonlyItems = useMemo<ExpenseItem[]>(
    () =>
      (displayExpense?.items ?? []).map((item) => ({
        ...item,
        can_edit: false,
        can_delete: false,
        can_approve: false,
      })),
    [displayExpense?.items],
  );

  if (!expenseId) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 flex h-[80vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 bg-gradient-to-r from-brand-50 via-white to-white px-6 py-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Expense Detail</p>
            <h2 className="mt-1 truncate text-xl font-bold text-gray-900">
              {displayExpense?.title ?? "Loading expense..."}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {displayExpense?.project_names?.join(", ") || "No projects linked"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#f8f9fc] px-6 py-5">
          {!displayExpense && isLoading ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-sm text-gray-500">Loading expense details...</div>
            </div>
          ) : (
            <div className="space-y-5">
              {isError ? (
                <div className="rounded-2xl border border-warning-100 bg-warning-50 px-4 py-3 text-sm text-warning-700">
                  Full detail could not be loaded from `/getExpense/:id`, so this modal is showing the data available from `/allExpenses`.
                </div>
              ) : null}

              <div className="rounded-2xl border border-gray-100 bg-white px-5 py-4 shadow-sm">
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Status</p>
                    <p className="mt-1 text-sm font-semibold text-blue-700">
                      {displayStatus.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Submitted On</p>
                    <p className="mt-1 text-sm font-semibold text-gray-800">{formatDate(displayExpense?.submitted_at)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Created By</p>
                    <p className="mt-1 text-sm font-semibold text-gray-800">{displayExpense?.created_by_name ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Total Amount</p>
                    <p className="mt-1 text-sm font-semibold text-gray-800">{formatCurrency(displayExpense?.total_amount ?? 0)}</p>
                  </div>
                </div>
                {displayExpense?.description ? (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Description</p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-600">{displayExpense.description}</p>
                  </div>
                ) : null}
              </div>

              <ExpenseSummary items={readonlyItems} />

              <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
                <div className="border-b border-gray-100 bg-gradient-to-r from-slate-50 to-gray-50 px-6 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">Expense Items</h3>
                      <p className="text-xs text-gray-500">All item cards for this submitted expense</p>
                    </div>
                    <span className="rounded-full bg-brand-100 px-2.5 py-1 text-xs font-bold text-brand-700">
                      {readonlyItems.length} {readonlyItems.length === 1 ? "item" : "items"}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 px-6 py-5">
                  {readonlyItems.length === 0 ? (
                    <div className="rounded-2xl border border-gray-100 bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
                      No expense items found.
                    </div>
                  ) : (
                    readonlyItems.map((item) => (
                      <ExpenseItemCard
                        key={item.id}
                        item={item}
                        onEdit={noop}
                        onDelete={noop}
                        onApprove={noop}
                        onReject={noop}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubmittedExpenseDetailModal;
