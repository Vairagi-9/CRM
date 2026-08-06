import certificateAccessFactory from "./certificateAccess";
import { buildLicenceKey, extractSoCodeParts, getProjectPrimaryContact, normalizeLicenceKeyWord } from "./licenceKeyHelpers";
import { LICENCE_KEY_STATIC_DATA } from "./licenceKeyStaticData";

const prefillLicenceKeyCertificateUsecase = ({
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
  const mapProjectOrders = (orders: any[]) =>
    orders?.map((order: any) => ({
      id: order.id,
      po_number: order.po_number ?? "",
      so_code: order.so_code ?? "",
      order_date: order.order_date ?? null,
      actual_dispatch_date: order.actual_dispatch_date ?? null,
      expected_dispatch_date: order.expected_dispatch_date ?? null,
    })) ?? [];

  return async (
    projectId: string,
    orderId: string | undefined,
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

    const projectOrders = Array.isArray(orders) ? orders : [];
    const requestedOrderId = String(orderId ?? "").trim();
    const selectedOrder = requestedOrderId
      ? projectOrders.find((order: any) => String(order?.id ?? "") === requestedOrderId)
      : null;

    if (requestedOrderId && !selectedOrder) {
      throw new ValidationError("Select a valid order for this project");
    }

    const primaryContact = getProjectPrimaryContact(project);
    const endClientFirstWord = normalizeLicenceKeyWord(
      project?.company_name || project?.epc,
      "",
    );
    const soCodeParts = extractSoCodeParts(selectedOrder?.so_code);

    return {
      project_id: project.id,
      order_id: selectedOrder?.id ?? "",
      client_name: project.epc ?? "",
      address: "",
      contact_email: primaryContact.contact_email,
      phone_number: primaryContact.phone_number,
      date: null,
      end_client_first_word: endClientFirstWord,
      software_name: LICENCE_KEY_STATIC_DATA.software_name,
      so_code: selectedOrder?.so_code ?? "",
      so_number: soCodeParts.so_number,
      year: soCodeParts.year,
      license_key: buildLicenceKey({
        endClientFirstWord,
        soCode: selectedOrder?.so_code,
      }),
      number_of_users_licensed: LICENCE_KEY_STATIC_DATA.number_of_users_licensed,
      valid_until: LICENCE_KEY_STATIC_DATA.valid_until,
      project_orders: mapProjectOrders(projectOrders),
    };
  };
};

export default prefillLicenceKeyCertificateUsecase;
