import type { OrderInvoiceHistorySummary } from "../../types";

interface GetOrderInvoiceHistoryDependencies {
  invoiceModel: {
    getOrderInvoiceHistory: (filters: {
      orderId: string;
      excludeInvoiceId?: string;
    }) => Promise<OrderInvoiceHistorySummary>;
  };
  ensureInvoiceProjectAccess: (
    projectId: string,
    userId: string,
    userPermissions: string[],
    userRole: string | undefined,
    action: "read",
  ) => Promise<void>;
}

const getOrderInvoiceHistoryUsecase = ({
  invoiceModel,
  ensureInvoiceProjectAccess,
}: GetOrderInvoiceHistoryDependencies) => {
  return async (
    filters: {
      project_id: string;
      order_id: string;
      exclude_invoice_id?: string;
    },
    userId: string,
    userPermissions: string[],
    userRole: string | undefined,
  ) => {
    await ensureInvoiceProjectAccess(
      filters.project_id,
      userId,
      userPermissions,
      userRole,
      "read",
    );

    return invoiceModel.getOrderInvoiceHistory({
      orderId: filters.order_id,
      excludeInvoiceId: filters.exclude_invoice_id,
    });
  };
};

export default getOrderInvoiceHistoryUsecase;
