const createLicenceKeyCertificateController = ({
  generateLicenceKeyCertificatePdfUsecase,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { payload, buffer } = await generateLicenceKeyCertificatePdfUsecase(
      req.body,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    const safeProjectName = String(payload.client_name || "licence-key")
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 80);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="licence-key-${safeProjectName}.pdf"`,
    );

    return res.status(201).send(buffer);
  });
};

export default createLicenceKeyCertificateController;
