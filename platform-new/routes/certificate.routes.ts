import { Router } from "express";
import { authenticate, isAuthorizedAny, validate } from "../middleware";
import {
  createLicenceKeyCertificate,
  createWarrantyCertificate,
  prefillLicenceKeyCertificate,
  prefillWarrantyCertificate,
  createItr,
  prefillItrCertificate,
} from "../controller/certificate";
import {
  licenceKeyCreateEntity,
  licenceKeyPrefillEntity,
  warrantyCreateEntity,
  warrantyPrefillEntity,
  itrCreateEntity,
  itrPrefillEntity,
} from "../entities/certificate";

const router = Router();

router.use(authenticate);

const PROJECT_READ_PERMISSIONS = [
  "project:read:all",
  "project:read:assigned",
  "project:read:own",
];

router.get(
  "/warranty/prefill/:projectId",
  isAuthorizedAny(PROJECT_READ_PERMISSIONS),
  validate(warrantyPrefillEntity),
  prefillWarrantyCertificate,
);

router.post(
  "/warranty",
  isAuthorizedAny(PROJECT_READ_PERMISSIONS),
  validate(warrantyCreateEntity),
  createWarrantyCertificate,
);

router.get(
  "/licence-key/prefill/:projectId",
  isAuthorizedAny(PROJECT_READ_PERMISSIONS),
  validate(licenceKeyPrefillEntity),
  prefillLicenceKeyCertificate,
);

router.post(
  "/licence-key",
  isAuthorizedAny(PROJECT_READ_PERMISSIONS),
  validate(licenceKeyCreateEntity),
  createLicenceKeyCertificate,
);

router.get(
  "/itr/prefill/:projectId",
  isAuthorizedAny(PROJECT_READ_PERMISSIONS),
  validate(itrPrefillEntity),
  prefillItrCertificate,
);

router.post(
  "/itr/pdf",
  isAuthorizedAny(PROJECT_READ_PERMISSIONS),
  validate(itrCreateEntity),
  createItr,
);

export default router;
