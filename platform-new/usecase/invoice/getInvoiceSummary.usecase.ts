import type { InvoiceSummary } from "../../types";

export interface GetInvoiceSummaryFilters {
  project_id?: string;
  date_from?: string;
  date_to?: string;
}

export interface DashboardInvoiceUser {
  id: string;
  role: string;
  permissions: string[];
}

interface GetInvoiceSummaryDependencies {
  invoiceModel: {
    getSummary: (filters: {
      project_id?: string;
      pi_date_from?: string;
      pi_date_to?: string;
      visibility_user_id?: string;
      visibility_scope?: "assigned" | "own" | "assigned_or_own";
    }) => Promise<InvoiceSummary>;
  };
}

const getInvoiceSummaryUsecase = ({
  invoiceModel,
}: GetInvoiceSummaryDependencies) => {
  return async (filters: GetInvoiceSummaryFilters, user: DashboardInvoiceUser) => {
    const canReadAll =
      user.role === "super_admin" ||
      user.role === "admin" ||
      user.permissions.includes("*") ||
      user.permissions.includes("invoice:manage") ||
      user.permissions.includes("invoice:read");

    const canReadAssigned = user.permissions.includes("invoice:read:assigned");

    return invoiceModel.getSummary({
      project_id: filters.project_id,
      pi_date_from: filters.date_from,
      pi_date_to: filters.date_to,
      visibility_user_id: !canReadAll && canReadAssigned ? user.id : undefined,
      visibility_scope: !canReadAll && canReadAssigned ? "assigned" : undefined,
    });
  };
};

export default getInvoiceSummaryUsecase;
