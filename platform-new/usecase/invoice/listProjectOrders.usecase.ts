const listProjectOrdersUsecase = ({
  invoiceModel,
  ensureInvoiceProjectAccess,
  logger,
}: any) => {
  return async (
    projectId: string,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    await ensureInvoiceProjectAccess(
      projectId,
      userId,
      userPermissions,
      userRole,
      "create",
    );

    const orders = await invoiceModel.findOrdersByProjectId(projectId);
    const trimmedOrders = orders.map((order: any) => ({
      id: order.id,
      po_number: order.po_number,
      order_date: order.order_date,
    }));

    logger.info("Invoice project orders fetched successfully", {
      projectId,
      userId,
      count: trimmedOrders.length,
    });

    return trimmedOrders;
  };
};

export default listProjectOrdersUsecase;
