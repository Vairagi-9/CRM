import { sanitizeFilename } from "../../usecase/certificate/itrHelpers";

/**
 * Create ITR Certificate Controller
 * Handles HTTP request for ITR PDF generation
 */
const createItrController = ({
  generateItrPdfUsecase,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    // Generate ITR PDF
    const { payload, buffer } = await generateItrPdfUsecase(
      req.body,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    // Sanitize project name for filename
    const safeProjectName = sanitizeFilename(
      payload.project_name || "itr-certificate",
      80
    );

    // Set response headers for PDF
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="ITR-${safeProjectName}.pdf"`,
    );

    // Send PDF buffer
    return res.status(201).send(buffer);
  });
};

export default createItrController;
