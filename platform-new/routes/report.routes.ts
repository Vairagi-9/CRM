import { Router } from "express";
import { authenticate, validate, isAuthorizedAny } from "../middleware";
import {
  createSalesTarget,
  createReportTarget,
  deleteReportTarget,
  deleteSalesTarget,
  getSalesTargetAchievement,
  getSalesTargetOrders,
  getSalesTargetInvoices,
  getReportAchievement,
  getReportDashboard,
  getReportMonthByNumber,
  getReportMonths,
  getReportExport,
  getReportProjectExport,
  getReportProjectDetails,
  getReportProjectSummary,
  getReportQuarters,
  getReportTargetById,
  listSalesTargetSummary,
  listSalesTargets,
  listReportTargets,
  replaceReportPeriods,
  updateReportTarget,
  updateSalesTarget,
} from "../controller/report";
import {
  createSalesTargetEntity,
  createReportTargetEntity,
  listReportTargetsEntity,
  monthNumberEntity,
  projectSummaryFiltersEntity,
  projectIdEntity,
  replaceReportPeriodsEntity,
  reportIdEntity,
  salesTargetInvoicesFiltersEntity,
  salesTargetFiltersEntity,
  updateSalesTargetEntity,
  updateReportTargetEntity,
} from "../entities/report";

const router = Router();
const requireCompanyReportRead = isAuthorizedAny(["report:read:company"]);
const requireSalesReportReadAccess = isAuthorizedAny([
  "report:read",
  "report:read:company",
  "report:read:own",
  "report:read:team",
]);
const requireSalesReportCreateAccess = isAuthorizedAny([
  "report:create:team-target",
  "report:create:company",
]);
const requireSalesReportUpdateAccess = isAuthorizedAny([
  "report:update:team-target",
  "report:update:company",
]);
const requireSalesReportDeleteAccess = isAuthorizedAny([
  "report:delete:team-target",
  "report:update:company",
]);
const requireReportTargetCreate = isAuthorizedAny(["report:create:company"]);
const requireReportTargetUpdate = isAuthorizedAny(["report:update:company"]);

router.use(authenticate);

// Company report target routes used by the existing super-admin financial reporting flow.
router.get(
  "/targets",
  requireCompanyReportRead,
  validate(listReportTargetsEntity),
  listReportTargets,
);

router.post(
  "/targets",
  requireReportTargetCreate,
  validate(createReportTargetEntity),
  createReportTarget,
);

router.get(
  "/targets/:id",
  requireCompanyReportRead,
  validate(reportIdEntity),
  getReportTargetById,
);

router.patch(
  "/targets/:id",
  requireReportTargetUpdate,
  validate([...reportIdEntity, ...updateReportTargetEntity]),
  updateReportTarget,
);

router.delete(
  "/targets/:id",
  requireReportTargetUpdate,
  validate(reportIdEntity),
  deleteReportTarget,
);

router.put(
  "/targets/:id/periods",
  requireReportTargetUpdate,
  validate([...reportIdEntity, ...replaceReportPeriodsEntity]),
  replaceReportPeriods,
);

router.get(
  "/targets/:id/achievement",
  requireCompanyReportRead,
  validate(reportIdEntity),
  getReportAchievement,
);

router.get(
  "/targets/:id/months",
  requireCompanyReportRead,
  validate(reportIdEntity),
  getReportMonths,
);

router.get(
  "/targets/:id/months/:monthNumber",
  requireCompanyReportRead,
  validate([...reportIdEntity, ...monthNumberEntity]),
  getReportMonthByNumber,
);

router.get(
  "/targets/:id/quarters",
  requireCompanyReportRead,
  validate(reportIdEntity),
  getReportQuarters,
);

router.get(
  "/targets/:id/dashboard",
  requireCompanyReportRead,
  validate(reportIdEntity),
  getReportDashboard,
);

router.get(
  "/targets/:id/export",
  requireCompanyReportRead,
  validate([...reportIdEntity, ...projectSummaryFiltersEntity]),
  getReportExport,
);

router.get(
  "/targets/:id/projects",
  requireCompanyReportRead,
  validate([...reportIdEntity, ...projectSummaryFiltersEntity]),
  getReportProjectSummary,
);

router.get(
  "/targets/:id/projects/export",
  requireCompanyReportRead,
  validate([...reportIdEntity, ...projectSummaryFiltersEntity]),
  getReportProjectExport,
);

router.get(
  "/targets/:id/projects/:projectId",
  requireCompanyReportRead,
  validate([...reportIdEntity, ...projectIdEntity]),
  getReportProjectDetails,
);

// Unified sales target routes: employees see own data, managers see assigned team data.
router.get(
  "/sales/targets",
  requireSalesReportReadAccess,
  validate(salesTargetFiltersEntity),
  listSalesTargets,
);

// Summary endpoint for cards/tables that need achieved, remaining, and progress data.
router.get(
  "/sales/targets/summary",
  requireSalesReportReadAccess,
  validate(salesTargetFiltersEntity),
  listSalesTargetSummary,
);

// Create one or many assigned sales targets in a single endpoint.
router.post(
  "/sales/targets",
  requireSalesReportCreateAccess,
  validate(createSalesTargetEntity),
  createSalesTarget,
);

router.put(
  "/sales/targets/:id",
  requireSalesReportUpdateAccess,
  validate([...reportIdEntity, ...updateSalesTargetEntity]),
  updateSalesTarget,
);

router.delete(
  "/sales/targets/:id",
  requireSalesReportDeleteAccess,
  validate(reportIdEntity),
  deleteSalesTarget,
);

// Detailed progress for a single sales target, including the computed achievement summary.
router.get(
  "/sales/targets/:id/achievement",
  requireSalesReportReadAccess,
  validate(reportIdEntity),
  getSalesTargetAchievement,
);

router.get(
  "/sales/targets/:id/orders",
  requireSalesReportReadAccess,
  validate([...reportIdEntity, ...salesTargetInvoicesFiltersEntity]),
  getSalesTargetOrders,
);

// Drill-down invoice list showing which collections contributed to the target achievement.
router.get(
  "/sales/targets/:id/invoices",
  requireSalesReportReadAccess,
  validate([...reportIdEntity, ...salesTargetInvoicesFiltersEntity]),
  getSalesTargetInvoices,
);

export default router;
