const deleteInvoiceUsecase = ({
  Database,
  invoiceModel,
  getInvoiceByIdUsecase,
  ensureInvoiceProjectAccess,
  ValidationError,
  logger,
}: any) => {
  return async (
    id: string,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    const existingInvoice = await getInvoiceByIdUsecase(
      id,
      userId,
      userPermissions,
      userRole,
    );

    await ensureInvoiceProjectAccess(
      existingInvoice.project_id,
      userId,
      userPermissions,
      userRole,
      "delete",
    );

    const transaction = await Database.beginTransaction();
    let committed = false;

    try {
      const deleted = await invoiceModel.deleteById(id, transaction);

      if (!deleted) {
        throw new ValidationError("The invoice could not be deleted.");
      }

      await Database.commitTransaction(transaction);
      committed = true;

      logger.info("Invoice deleted successfully", {
        invoiceId: id,
        projectId: existingInvoice.project_id,
        userId,
      });

      return { id };
    } catch (error) {
      if (!committed) {
        await Database.rollbackTransaction(transaction);
      }
      throw error;
    }
  };
};

export default deleteInvoiceUsecase;
