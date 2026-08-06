import certificateAccessFactory from "./certificateAccess";

const prefillWarrantyCertificateUsecase = ({
  projectModel,
  orderModel,
  ValidationError,
  NotFoundError,
  AuthorizationError,
  canReadProject,
}: any) => {
  // Use the common certificate access function
  const ensureProjectAccess = certificateAccessFactory({
    projectModel,
    canReadProject,
    NotFoundError,
    AuthorizationError,
    ValidationError,
  });
  const STATIC_ITEM_NAMES = [
    "Control Panel with Accessories",
    "HK Intellimon - IOT DCU",
    "HK Intellimon - IOT DCU",
  ];

  const buildProjectSerialPrefix = (projectName: unknown) => {
    const normalized = String(projectName ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    return normalized || "PROJECT";
  };

  return async (
    projectId: string,
    selectedOrderId: string | undefined,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    const project = await ensureProjectAccess(projectId, userId, userPermissions, userRole);
    const { orders } = await orderModel.findAll({
      project_id: projectId,
      page: 1,
      limit: 20,
      sortBy: "created_at",
      sortOrder: "desc",
    });
    const availableOrders = Array.isArray(orders) ? orders : [];
    const requestedOrderId = String(selectedOrderId ?? "").trim();
    const activeOrder =
      requestedOrderId.length > 0
        ? availableOrders.find((order: any) => order.id === requestedOrderId) ?? null
        : null;

    if (requestedOrderId && !activeOrder) {
      throw new ValidationError("Select a valid order for this project");
    }

    const orderItems = Array.isArray(activeOrder?.items) ? activeOrder.items.slice(0, 2) : [];

    return {
      project_id: project.id,
      order_id: activeOrder?.id ?? "",
      project_name: project.name ?? "",
      company_name: project.company_name ?? "",
      state: project.state ?? "",
      city: project.city ?? "",
      ac_capacity: project.ac_capacity ?? "",
      dc_capacity: project.dc_capacity ?? "",
      epc: project.epc ?? "",
      commissioning_date: project.commissioning_date ?? null,
      customer_name: project.epc ?? "",
      purchase_order_no: activeOrder?.po_number ?? "",
      so_code: activeOrder?.so_code ?? "",
      delivery_date: null,
      warranty_years: 2,
      equipment_details: [
        {
          item_name: STATIC_ITEM_NAMES[0],
          serial_number: activeOrder
            ? `${buildProjectSerialPrefix(project.name)}\n(${activeOrder.so_code ?? "-"})`
            : "-",
          make: "HKRP",
          warranty_years: "DCU & ROUTER WARRANTY IS OF 2 YEARS.",
        },
        {
          item_name: STATIC_ITEM_NAMES[1],
          serial_number:
            orderItems[0]?.serial_number ??
            orderItems[0]?.inventory?.model_number ??
            "-",
          make: "HKRP",
          warranty_years: "2 year",
        },
        {
          item_name: STATIC_ITEM_NAMES[2],
          serial_number:
            orderItems[1]?.serial_number ??
            orderItems[1]?.inventory?.model_number ??
            "-",
          make: "HKRP",
          warranty_years: "2 year",
        },
      ],
      project_orders:
        availableOrders.map((order: any) => ({
          id: order.id,
          po_number: order.po_number ?? "",
          so_code: order.so_code ?? "",
          order_date: order.order_date ?? null,
          actual_dispatch_date: order.actual_dispatch_date ?? null,
          expected_dispatch_date: order.expected_dispatch_date ?? null,
        })) ?? [],
    };
  };
};

export default prefillWarrantyCertificateUsecase;
