const getExpensePdfController = ({
  getExpensePdfUsecase,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const embeddedAttachmentsRaw =
      req?.body?.embedded_attachments ??
      req?.body?.embeddedAttachments ??
      req?.body?.attachments ??
      req?.body?.attachment_data_urls ??
      req?.body?.attachmentDataUrls;
    const embedded_attachments = Array.isArray(embeddedAttachmentsRaw)
      ? embeddedAttachmentsRaw
          .map((entry: unknown) => String(entry ?? "").trim())
          .filter(Boolean)
      : [];
    const { expense, buffer } = await getExpensePdfUsecase(
      req.params.id,
      user.id,
      user.role,
      user.permissions,
      embedded_attachments.length ? { embedded_attachments } : undefined,
    );

    const safeExpenseTitle = String(expense?.so_code ?? expense?.id ?? "expense")
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 80);
    const fileName = `expense-${safeExpenseTitle || expense.id}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    // Avoid stale PDFs after updates (phone number, receipts, etc.)
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    // Default to inline preview so browsers can render/print without forcing download.
    const download =
      String(req.query?.download ?? req.query?.dl ?? "")
        .trim()
        .toLowerCase() === "true" ||
      String(req.query?.download ?? req.query?.dl ?? "")
        .trim() === "1";
    res.setHeader(
      "Content-Disposition",
      `${download ? "attachment" : "inline"}; filename="${fileName}"`,
    );
    return res.status(200).send(buffer);
  });
};

export default getExpensePdfController;
