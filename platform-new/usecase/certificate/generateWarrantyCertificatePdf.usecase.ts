import certificateAccessFactory from "./certificateAccess";

const generateWarrantyCertificatePdfUsecase = ({
  projectModel,
  orderModel,
  generateWarrantyCertificatePdfBuffer,
  normalizeEquipmentDetails,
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

  const normalizeText = (value: unknown, fallback = "") => {
    const text = String(value ?? "").trim();
    return text || fallback;
  };

  const normalizeWarrantyYears = (value: unknown) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 2;
    }
    return parsed;
  };

  const formatWarrantyYearsText = (years: number) => {
    if (Number.isInteger(years)) {
      return `${years} ${years === 1 ? "year" : "years"}`;
    }
    return `${years} years`;
  };

  const buildProjectSerialPrefix = (projectName: unknown) => {
    const normalized = String(projectName ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    return normalized || "PROJECT";
  };

  const buildEquipmentDetailsFromOrder = (project: any, order: any, years: number) => {
    const yearsText = formatWarrantyYearsText(years);
    const serialRows = [
      {
        serial_number: `${buildProjectSerialPrefix(project?.name)}\n(${normalizeText(order?.so_code, "-")})`,
        warranty_years: `DCU & ROUTER WARRANTY IS OF ${String(years).replace(/\.0$/, "")} ${years === 1 ? "YEAR" : "YEARS"}.`,
      },
    ];

    const orderItemRows = (order?.items ?? []).slice(0, 2).map((item: any) => {
      const inventory = item.inventory ?? {};

      return {
        serial_number:
          normalizeText(item.serial_number) ||
          normalizeText(inventory.model_number) ||
          "-",
        warranty_years: yearsText,
      };
    });

    const mergedRows = [...serialRows, ...orderItemRows];

    return STATIC_ITEM_NAMES.map((item_name, index) => ({
      item_name,
      serial_number: mergedRows[index]?.serial_number ?? "-",
      make: "HKRP",
      warranty_years: mergedRows[index]?.warranty_years ?? yearsText,
    }));
  };

  const normalizeIncomingEquipmentDetails = (rows: any[], years: number) => {
    const yearsText = formatWarrantyYearsText(years);

    return STATIC_ITEM_NAMES.map((item_name, index) => ({
      item_name,
      serial_number: normalizeText(rows[index]?.serial_number, "-"),
      make: "HKRP",
      warranty_years:
        index === 0
          ? normalizeText(
              rows[index]?.warranty_years,
              `DCU & ROUTER WARRANTY IS OF ${String(years).replace(/\.0$/, "")} ${years === 1 ? "YEAR" : "YEARS"}.`,
            )
          : normalizeText(rows[index]?.warranty_years, yearsText),
    }));
  };

  return async (
    payload: any,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    const projectId = String(payload?.project_id ?? "").trim();
    if (!projectId) {
      throw new ValidationError("Project ID is required. Please select a valid project.");
    }
    const orderId = String(payload?.order_id ?? "").trim();
    if (!orderId) {
      throw new ValidationError("Order is required. Please select an order from the dropdown.");
    }
    if (!payload?.delivery_date) {
      throw new ValidationError("Delivery date is required. Please select a delivery date.");
    }
    if (payload?.warranty_years === undefined || payload?.warranty_years === null || payload?.warranty_years === '') {
      throw new ValidationError("Warranty years is required. Please enter the warranty period.");
    }

    const project = await ensureProjectAccess(projectId, userId, userPermissions, userRole);
    const selectedOrder = await orderModel.findById(orderId);
    if (!selectedOrder || String(selectedOrder.project_id ?? "") !== project.id) {
      throw new ValidationError("Select a valid order for this project");
    }
    const warrantyYears = normalizeWarrantyYears(payload?.warranty_years);
    const incomingEquipmentDetails = normalizeEquipmentDetails(
      payload?.equipment_details ?? payload?.equipmentDetails,
    );
    const autoEquipmentDetails = buildEquipmentDetailsFromOrder(
      project,
      selectedOrder,
      warrantyYears,
    );

    const mergedPayload = {
      ...payload,
      project_id: project.id,
      order_id: selectedOrder.id,
      project_name: payload.project_name || project.name || "",
      company_name: payload.company_name || project.company_name || "",
      state: payload.state || project.state || "",
      city: payload.city || project.city || "",
      ac_capacity: payload.ac_capacity || project.ac_capacity || "",
      dc_capacity: payload.dc_capacity || project.dc_capacity || "",
      epc: payload.epc || project.epc || "",
      commissioning_date: payload.commissioning_date || project.commissioning_date || null,
      customer_name:
        payload.customer_name ||
        project.epc ||
        "",
      purchase_order_no:
        payload.purchase_order_no ||
        payload.po_number ||
        selectedOrder?.po_number ||
        "-",
      so_code: selectedOrder?.so_code || "",
      delivery_date: payload.delivery_date,
      warranty_years: warrantyYears,
      equipment_details:
        incomingEquipmentDetails.length > 0
          ? normalizeIncomingEquipmentDetails(incomingEquipmentDetails, warrantyYears)
          : autoEquipmentDetails,
    };

    if (!mergedPayload.equipment_details.length) {
          mergedPayload.equipment_details = [
        {
          item_name: STATIC_ITEM_NAMES[0],
          serial_number: `${buildProjectSerialPrefix(project?.name)}\n(${normalizeText(selectedOrder?.so_code, "-")})`,
          make: "HKRP",
          warranty_years: `DCU & ROUTER WARRANTY IS OF ${String(warrantyYears).replace(/\.0$/, "")} ${warrantyYears === 1 ? "YEAR" : "YEARS"}.`,
        },
        {
          item_name: STATIC_ITEM_NAMES[1],
          serial_number: "-",
          make: "HKRP",
          warranty_years: formatWarrantyYearsText(warrantyYears),
        },
        {
          item_name: STATIC_ITEM_NAMES[2],
          serial_number: "-",
          make: "HKRP",
          warranty_years: formatWarrantyYearsText(warrantyYears),
        },
      ];
    }

    const buffer = await generateWarrantyCertificatePdfBuffer(mergedPayload);
    return { project, payload: mergedPayload, buffer };
  };
};

export default generateWarrantyCertificatePdfUsecase;
