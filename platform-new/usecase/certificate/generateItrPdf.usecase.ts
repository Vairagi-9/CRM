import certificateAccessFactory from "./certificateAccess";
import { buildItrPayload, validateItrData } from "./itrHelpers";

/**
 * Generate ITR PDF Use Case
 * Handles business logic for ITR certificate PDF generation
 */
const generateItrPdfUsecase = ({
  projectModel,
  orderModel,
  generateItrPdfBuffer,
  ValidationError,
  NotFoundError,
  AuthorizationError,
  canReadProject,
  logger,
}: any) => {
  // Use the common certificate access function
  const ensureProjectAccess = certificateAccessFactory({
    projectModel,
    canReadProject,
    NotFoundError,
    AuthorizationError,
    ValidationError,
  });

  return async (
    payload: any,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    // Validate project ID
    const projectId = String(payload?.project_id ?? "").trim();
    if (!projectId) {
      throw new ValidationError("Project ID is required. Please select a valid project.");
    }

    // Check project access permissions
    const project = await ensureProjectAccess(projectId, userId, userPermissions, userRole);

    // Optionally fetch order data if order_id is provided
    let selectedOrder = null;
    if (payload.order_id) {
      try {
        selectedOrder = await orderModel.findById(payload.order_id);
        
        // Verify order belongs to this project
        if (selectedOrder && String(selectedOrder.project_id ?? "") !== project.id) {
          logger.warn(`Order ${payload.order_id} does not belong to project ${project.id}`);
          selectedOrder = null;
        }
      } catch (error) {
        logger.error("Error fetching order for ITR:", error);
        selectedOrder = null;
      }
    }

    // Build complete ITR payload with defaults
    const mergedPayload = buildItrPayload(payload, project, selectedOrder);

    // Validate required fields
    const missingFields = validateItrData(mergedPayload);
    if (missingFields.length > 0) {
      throw new ValidationError(
        `Please fill in the following required fields: ${missingFields.join(", ")}`
      );
    }

    // Log ITR generation
    logger.info(`Generating ITR PDF for project: ${project.id} by user: ${userId}`);

    // Generate PDF buffer
    const buffer = await generateItrPdfBuffer(mergedPayload);

    // Return payload and buffer
    return {
      project,
      payload: mergedPayload,
      buffer,
    };
  };
};

export default generateItrPdfUsecase;
