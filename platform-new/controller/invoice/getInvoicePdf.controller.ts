const getInvoicePdfController = ({
  getInvoicePdfUsecase,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { invoice, buffer } = await getInvoicePdfUsecase(
      req.params.id,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    const safePiNumber = invoice.pi_number.replace(/[^a-zA-Z0-9_-]/g, "-");
    const fileName = `invoice-${safePiNumber}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${fileName}"`);
    return res.status(200).send(buffer);
  });
};

export default getInvoicePdfController;
