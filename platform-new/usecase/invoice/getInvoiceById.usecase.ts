const getInvoiceByIdUsecase = ({
  invoiceModel,
  NotFoundError,
  ensureInvoiceProjectAccess,
  buildInvoiceSnapshotKey,
  downloadInvoiceSnapshot,
  mergeInvoiceSnapshot,
  HKRP_SELLER_DETAILS,
  logger,
}: any) => {
  return async (
    id: string,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    const invoice = await invoiceModel.findById(id);

    if (!invoice) {
      logger.warn("Invoice not found", { invoiceId: id, userId });
      throw new NotFoundError("Invoice");
    }

    await ensureInvoiceProjectAccess(
      invoice.project_id,
      userId,
      userPermissions,
      userRole,
      "read",
    );

    let snapshot = null;
    try {
      snapshot = await downloadInvoiceSnapshot(buildInvoiceSnapshotKey(invoice.id));
    } catch (error: any) {
      logger.warn("Invoice snapshot unavailable, falling back to defaults", {
        invoiceId: id,
        userId,
        error: error?.message,
      });
    }
    const enrichedInvoice = mergeInvoiceSnapshot(
      invoice,
      snapshot,
      HKRP_SELLER_DETAILS,
    );

    logger.info("Invoice fetched successfully", {
      invoiceId: id,
      userId,
    });

    return enrichedInvoice;
  };
};

export default getInvoiceByIdUsecase;
