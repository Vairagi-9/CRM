import { Router } from "express";
import { authenticate, validate } from "../middleware";
import { getImportFileStateAnalytics } from "../controller/importFile";
import { importFileStateAnalyticsFiltersEntity } from "../entities/importFile";

const router = Router();

router.use(authenticate);

// GET /api/analytics/state
router.get(
  "/state",
  validate(importFileStateAnalyticsFiltersEntity),
  getImportFileStateAnalytics,
);

export default router;

