import type { Expense, ExpenseItem, ExpenseStatus } from "./expense.types";

const toAmount = (value: unknown) => {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
};

const getApprovedAmount = (item: ExpenseItem) =>
  item.status === "approved" ? toAmount(item.approved_amount ?? item.amount) : 0;

export const deriveExpenseStatus = (expense: Pick<Expense, "status" | "items">): ExpenseStatus => {
  if (expense.status === "draft") {
    return "draft";
  }

  const items = expense.items ?? [];
  if (items.length === 0) {
    return expense.status;
  }

  const hasPending = items.some((item) => item.status === "pending");
  const hasAnyReviewed = items.some((item) => item.status === "approved" || item.status === "rejected");
  if (hasPending) {
    // Show progress as partially approved once review has started, even if some items are still pending.
    return hasAnyReviewed ? "partially_approved" : "submitted";
  }

  const totalAmount = items.reduce((sum, item) => sum + toAmount(item.amount), 0);
  const totalApprovedAmount = items.reduce((sum, item) => sum + getApprovedAmount(item), 0);
  const allRejected = items.every((item) => item.status === "rejected");
  const fullyApproved = items.every(
    (item) =>
      item.status === "approved" &&
      toAmount(item.approved_amount ?? item.amount) >= toAmount(item.amount),
  );

  if (allRejected || totalApprovedAmount <= 0) {
    return "rejected";
  }

  if (fullyApproved && totalApprovedAmount >= totalAmount) {
    return "approved";
  }

  if (totalApprovedAmount > 0 && totalApprovedAmount < totalAmount) {
    return "partially_approved";
  }

  return expense.status;
};
