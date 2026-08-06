import certificateAccessFactory from "./certificateAccess";
import { clean, getDefaultItrTestRows } from "./itrHelpers";

/**
 * Prefill ITR Certificate Use Case
 * Retrieves and formats project data for ITR certificate form
 */
const prefillItrCertificateUsecase = ({
  projectModel,
  orderModel,
  canReadProject,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  const ensureProjectAccess = certificateAccessFactory({
    projectModel,
    canReadProject,
    NotFoundError,
    AuthorizationError,
    ValidationError,
  });

  return async (
    projectId: string,
    orderId: string | undefined,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    const project = await ensureProjectAccess(projectId, userId, userPermissions, userRole);

    let projectOrders: any[] = [];
    let selectedOrder: any = null;
    const requestedOrderId = String(orderId ?? "").trim();

    try {
      const { orders } = await orderModel.findAll({
        project_id: projectId,
        page: 1,
        limit: 20,
        sortBy: "created_at",
        sortOrder: "desc",
      });

      projectOrders = Array.isArray(orders) ? orders : [];

      if (requestedOrderId) {
        selectedOrder = projectOrders.find(
          (order: any) => String(order?.id ?? "") === requestedOrderId,
        );
      }

      if (requestedOrderId && !selectedOrder) {
        throw new ValidationError("Select a valid order for this project");
      }
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }

      logger.error("Error fetching orders for ITR prefill:", error);
      projectOrders = [];
      selectedOrder = null;
    }

    const prefillData = {
      project_id: project.id,
      project_name: clean(project.name),
      order_id: selectedOrder?.id ?? "",
      so_code: clean(selectedOrder?.so_code),
      customer_name: clean(project.company_name),
      end_client: clean(project.epc),
      po_no: clean(selectedOrder?.po_number),
      itr_no: "",
      itr_date: "",
      job_code: clean(selectedOrder?.so_code),
      item_panel_sn: "",
      ref_drawing_1: "",
      ref_drawing_2: "",
      test_rows: getDefaultItrTestRows(),
      project_orders: projectOrders.map((order: any) => ({
        id: order.id,
        po_number: order.po_number ?? "",
        so_code: order.so_code ?? "",
        order_date: order.order_date ?? null,
        actual_dispatch_date: order.actual_dispatch_date ?? null,
        expected_dispatch_date: order.expected_dispatch_date ?? null,
      })),
    };

    logger.info(`ITR prefill data generated for project: ${project.id}`);

    return prefillData;
  };
};

export default prefillItrCertificateUsecase;
