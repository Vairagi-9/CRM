import { ApiResponseHandler } from "../../utils/apiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { logger } from "../../utils/logger";
import { getDashboardSummaryUsecase } from "../../usecase/dashboard";
import getDashboardSummaryControllerFactory from "./getDashboardSummary.controller";

export const getDashboardSummary = getDashboardSummaryControllerFactory({
  getDashboardSummaryUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
});
