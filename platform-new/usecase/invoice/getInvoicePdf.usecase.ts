const getInvoicePdfUsecase = ({
  buildInvoicePdfKey,
  downloadInvoicePdfBuffer,
  getInvoiceByIdUsecase,
  generateInvoicePdfBuffer,
  HKRP_SELLER_DETAILS,
  uploadInvoicePdfBuffer,
  logger,
}: any) => {
  return async (
    id: string,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    const invoice = await getInvoiceByIdUsecase(
      id,
      userId,
      userPermissions,
      userRole,
    );
    const pdfKey = buildInvoicePdfKey(invoice.id);
    let buffer = await downloadInvoicePdfBuffer(pdfKey);

    if (!buffer) {
      buffer = await generateInvoicePdfBuffer(
        invoice,
        invoice.seller_details ?? HKRP_SELLER_DETAILS,
      );
      await uploadInvoicePdfBuffer(pdfKey, buffer);
    }

    logger.info("Invoice PDF generated successfully", {
      invoiceId: id,
      userId,
    });

    return { invoice, buffer };
  };
};

export default getInvoicePdfUsecase;
