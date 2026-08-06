import { Router } from "express";
import { authenticate, validate, isAuthorizedAny } from "../middleware";
import {
  bulkDeleteCompanies,
  createCompany,
  getCompanyById,
  getCompanyProjectsSummary,
  getCompanySummary,
  listCompanies,
  updateCompany,
} from "../controller/company";
import {
  bulkDeleteCompaniesEntity,
  companyIdEntity,
  createCompanyEntity,
  listCompaniesEntity,
  updateCompanyEntity,
} from "../entities/company";

const router = Router();

router.use(authenticate);

router.get(
  "/summary",
  isAuthorizedAny(["company:read", "company:manage"]),
  getCompanySummary,
);

router.get(
  "/",
  isAuthorizedAny(["company:read", "company:manage"]),
  validate(listCompaniesEntity),
  listCompanies,
);

router.post(
  "/",
  isAuthorizedAny(["company:create", "company:manage"]),
  validate(createCompanyEntity),
  createCompany,
);

router.patch(
  "/bulk-delete",
  isAuthorizedAny(["company:delete", "company:manage"]),
  validate(bulkDeleteCompaniesEntity),
  bulkDeleteCompanies,
);

router.patch(
  "/:id",
  isAuthorizedAny(["company:update", "company:manage"]),
  validate([...companyIdEntity, ...updateCompanyEntity]),
  updateCompany,
);

router.get(
  "/:id/project-summary",
  isAuthorizedAny(["company:read", "company:manage"]),
  validate(companyIdEntity),
  getCompanyProjectsSummary,
);

router.get(
  "/:id",
  isAuthorizedAny(["company:read", "company:manage"]),
  validate(companyIdEntity),
  getCompanyById,
);

export default router;
