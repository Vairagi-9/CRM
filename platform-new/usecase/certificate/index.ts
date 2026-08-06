import { orderModel, projectModel } from "../../models";
import { AuthorizationError, NotFoundError, ValidationError, logger } from "../../utils";
import { canReadProject } from "../project/projectPermissions";
import generateLicenceKeyCertificatePdfUsecaseFactory from "./generateLicenceKeyCertificatePdf.usecase";
import generateWarrantyCertificatePdfUsecaseFactory from "./generateWarrantyCertificatePdf.usecase";
import generateItrPdfUsecaseFactory from "./generateItrPdf.usecase";
import prefillLicenceKeyCertificateUsecaseFactory from "./prefillLicenceKeyCertificate.usecase";
import prefillWarrantyCertificateUsecaseFactory from "./prefillWarrantyCertificate.usecase";
import prefillItrCertificateUsecaseFactory from "./prefillItrCertificate.usecase";
import { generateLicenceKeyPdfBuffer } from "./licenceKeyPdf";
import { normalizeEquipmentDetails } from "./warrantyCertificateHelpers";
import { generateWarrantyCertificatePdfBuffer } from "./warrantyCertificatePdfProgrammatic";
import { generateItrPdfBuffer } from "./itrPdf";

/**
 * Shared dependencies for all certificate use cases
 */
const shared = {
  projectModel,
  orderModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  canReadProject,
  logger,
  normalizeEquipmentDetails,
  generateLicenceKeyPdfBuffer,
  generateWarrantyCertificatePdfBuffer,
  generateItrPdfBuffer,
};

// ─────────────────────────────────────────────────────────────────────────────
// Warranty Certificate Use Cases
// ─────────────────────────────────────────────────────────────────────────────

export const prefillWarrantyCertificateUsecase =
  prefillWarrantyCertificateUsecaseFactory(shared);

export const generateWarrantyCertificatePdfUsecase =
  generateWarrantyCertificatePdfUsecaseFactory(shared);

// ─────────────────────────────────────────────────────────────────────────────
// Licence Key Certificate Use Cases
// ─────────────────────────────────────────────────────────────────────────────

export const prefillLicenceKeyCertificateUsecase =
  prefillLicenceKeyCertificateUsecaseFactory(shared);

export const generateLicenceKeyCertificatePdfUsecase =
  generateLicenceKeyCertificatePdfUsecaseFactory(shared);

// ─────────────────────────────────────────────────────────────────────────────
// ITR Certificate Use Cases
// ─────────────────────────────────────────────────────────────────────────────

export const generateItrPdfUsecase = generateItrPdfUsecaseFactory(shared);

export const prefillItrCertificateUsecase = prefillItrCertificateUsecaseFactory(shared);
