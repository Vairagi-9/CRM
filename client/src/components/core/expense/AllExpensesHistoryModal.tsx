import React from "react";
import type { Expense } from "./expense.types";

interface AllExpensesHistoryModalProps {
  expenses: Expense[];
  isLoading: boolean;
  isOpen: boolean;
  onClose: () => void;
  onSelectExpense: (expense: Expense) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  canEditExpense?: (expense: Expense) => boolean;
  canDeleteExpense?: (expense: Expense) => boolean;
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
  draft: "text-gray-700 bg-gray-100",
  submitted: "text-blue-700 bg-blue-100",
  approved: "text-green-700 bg-green-100",
  partially_approved: "text-yellow-700 bg-yellow-100",
  rejected: "text-red-700 bg-red-100",
};

const statusLabelMap: Record<Expense["status"], string> = {
  draft: "Draft",
  submitted: "Submitted",
  approved: "Approved",
  partially_approved: "Partially Approved",
  rejected: "Rejected",
};

const AllExpensesHistoryModal: React.FC<AllExpensesHistoryModalProps> = ({
  expenses,
  isLoading,
  isOpen,
  onClose,
  onSelectExpense,
  onEditExpense,
  onDeleteExpense,
  canEditExpense,
  canDeleteExpense,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 flex h-[80vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 bg-gradient-to-r from-brand-50 via-white to-white px-6 py-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Expense History</p>
            <h2 className="mt-1 truncate text-xl font-bold text-gray-900">Submitted Expenses</h2>
            
          </div>

          
        </div>

        <div className="flex-1 overflow-y-auto bg-[#f8f9fc] px-6 py-5">
          {isLoading ? (
            <div className="text-sm text-gray-500">Loading expenses...</div>
          ) : expenses.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
              No expenses found.
            </div>
          ) : (
            <div className="space-y-3">
              {expenses.map((entry) => {
                const allowEdit = canEditExpense?.(entry) ?? false;
                const allowDelete = canDeleteExpense?.(entry) ?? false;

                return (
                  <div
                    key={entry.id}
                    className="w-full rounded-2xl border border-gray-100 bg-white px-4 py-4 text-left transition-all hover:border-brand-200 hover:shadow-sm"
                  >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-900">{entry.title}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        {entry.project_names?.join(", ") || "No project names"}
                      </p>
                    </div>
                    <div className="flex items-start gap-2">
                      {allowEdit || allowDelete ? (
                        <>
                          {allowEdit ? (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                onEditExpense(entry);
                              }}
                              className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 transition-colors hover:bg-brand-100"
                            >
                              Edit
                            </button>
                          ) : null}
                          {allowDelete ? (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                onDeleteExpense(entry);
                              }}
                              className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition-colors hover:bg-red-100"
                            >
                              Delete
                            </button>
                          ) : null}
                        </>
                      ) : null}
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusBadgeMap[entry.status]}`}>
                        {statusLabelMap[entry.status]}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500">
                    <span>Total: <span className="font-semibold text-gray-800">{formatCurrency(entry.total_amount)}</span></span>
                    <span>Items: <span className="font-semibold text-gray-800">{entry.items?.length ?? 0}</span></span>
                    <span>
                      {entry.status === "submitted" ? "Submitted" : "Updated"}:{" "}
                      <span className="font-semibold text-gray-800">
                        {formatDate(entry.status === "submitted" ? entry.submitted_at : entry.updated_at)}
                      </span>
                    </span>
                    <span>Created By: <span className="font-semibold text-gray-800">{entry.created_by_name ?? "—"}</span></span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectExpense(entry)}
                    className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800"
                  >
                    View full detail
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AllExpensesHistoryModal;
