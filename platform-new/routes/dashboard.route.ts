import { Router } from "express";
import { authenticate, validate } from "../middleware";
import { getDashboardSummary } from "../controller/dashboard";
import { getDashboardSummaryEntity } from "../entities/dashboard";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  validate(getDashboardSummaryEntity),
  getDashboardSummary,
);

export default router;
