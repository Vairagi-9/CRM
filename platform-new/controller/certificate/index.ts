import { ApiResponseHandler, asyncHandler } from "../../utils";
import * as certificateUsecase from "../../usecase/certificate";
import createLicenceKeyCertificateController from "./createLicenceKeyCertificate.controller";
import createWarrantyCertificateController from "./createWarrantyCertificate.controller";
import prefillLicenceKeyCertificateController from "./prefillLicenceKeyCertificate.controller";
import prefillWarrantyCertificateController from "./prefillWarrantyCertificate.controller";
import createItrControllerFactory from "./createItr.controller";
import prefillItrCertificateControllerFactory from "./prefillItrCertificate.controller";

const dependencies = {
  ...certificateUsecase,
  ApiResponseHandler,
  asyncHandler,
};

export const prefillWarrantyCertificate =
  prefillWarrantyCertificateController(dependencies);

export const createWarrantyCertificate =
  createWarrantyCertificateController(dependencies);

export const prefillLicenceKeyCertificate =
  prefillLicenceKeyCertificateController(dependencies);

export const createLicenceKeyCertificate =
  createLicenceKeyCertificateController(dependencies);

export const createItr =
  createItrControllerFactory(dependencies);

export const prefillItrCertificate =
  prefillItrCertificateControllerFactory(dependencies);