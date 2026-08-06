const createWarrantyCertificateController = ({
  generateWarrantyCertificatePdfUsecase,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { payload, buffer } = await generateWarrantyCertificatePdfUsecase(
      req.body,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    const safeProjectName = String(payload.project_name || "project")
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 80);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="warranty-${safeProjectName}.pdf"`,
    );

    return res.status(201).send(buffer);
  });
};

export default createWarrantyCertificateController;

