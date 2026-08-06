import certificateAccessFactory from "./certificateAccess";
import { buildLicenceKey, extractSoCodeParts, normalizeLicenceKeyWord } from "./licenceKeyHelpers";
import { LICENCE_KEY_STATIC_DATA } from "./licenceKeyStaticData";

const generateLicenceKeyCertificatePdfUsecase = ({
  projectModel,
  orderModel,
  generateLicenceKeyPdfBuffer,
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

  const clean = (value: unknown) => String(value ?? "").trim();

  return async (
    payload: any,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    const projectId = clean(payload?.project_id);
    const orderId = clean(payload?.order_id);

    if (!projectId) {
      throw new ValidationError("Project ID is required. Please select a valid project.");
    }
    if (!orderId) {
      throw new ValidationError("Order is required. Please select an order from the dropdown.");
    }
    if (!payload?.date) {
      throw new ValidationError("Date is required. Please select a certificate issue date.");
    }

    const project = await ensureProjectAccess(projectId, userId, userPermissions, userRole);
    const selectedOrder = await orderModel.findById(orderId);

    if (!selectedOrder || String(selectedOrder.project_id ?? "") !== project.id) {
      throw new ValidationError("Select a valid order for this project");
    }

    const clientName =
      clean(payload?.client_name) ||
      clean(project?.epc) ||
      clean(project?.company_name) ||
      "-";
    const endClientFirstWord =
      clean(payload?.end_client_first_word) ||
      normalizeLicenceKeyWord(project?.company_name || clientName);
    const soCode = clean(payload?.so_code) || clean(selectedOrder?.so_code);

    if (!soCode) {
      throw new ValidationError("SO code is missing for the selected order. Please select an order with a valid SO code.");
    }

    const soCodeParts = extractSoCodeParts(soCode);
    const mergedPayload = {
      project_id: project.id,
      order_id: selectedOrder.id,
      date: payload.date,
      client_name: clientName,
      address: clean(payload?.address),
      contact_email: clean(payload?.contact_email),
      phone_number: clean(payload?.phone_number),
      end_client_first_word: endClientFirstWord,
      software_name: LICENCE_KEY_STATIC_DATA.software_name,
      so_code: soCode,
      so_number: soCodeParts.so_number,
      year: soCodeParts.year,
      license_key:
        clean(payload?.license_key) ||
        buildLicenceKey({
          endClientFirstWord,
          soCode,
        }),
      number_of_users_licensed: LICENCE_KEY_STATIC_DATA.number_of_users_licensed,
      valid_until: LICENCE_KEY_STATIC_DATA.valid_until,
      terms_and_conditions: LICENCE_KEY_STATIC_DATA.terms_and_conditions,
      authorized_by: LICENCE_KEY_STATIC_DATA.authorized_by,
    };

    const buffer = await generateLicenceKeyPdfBuffer(mergedPayload);
    return { project, payload: mergedPayload, buffer };
  };
};

export default generateLicenceKeyCertificatePdfUsecase;
