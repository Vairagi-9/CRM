import React from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import ExpenseDetailPage from "@/components/core/expense/ExpenseDetailPage";
import type { Expense } from "@/components/core/expense/expense.types";

const ExpenseDetailRoutePage: React.FC = () => {
  const { expenseId } = useParams<{ expenseId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const summaryExpense =
    (location.state as { summaryExpense?: Expense | null } | undefined)?.summaryExpense ?? null;

  if (!expenseId?.trim()) {
    return <Navigate to="/expense" replace />;
  }

  return (
    <ExpenseDetailPage
      expenseId={expenseId}
      summaryExpense={summaryExpense}
      onBack={() => navigate("/expense", { replace: false })}
    />
  );
};

export default ExpenseDetailRoutePage;
