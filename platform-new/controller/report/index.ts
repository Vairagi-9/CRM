import { ApiResponseHandler } from "../../utils/apiResponse";
import { getPaginationParams } from "../../utils/pagination";
import { asyncHandler } from "../../utils/asyncHandler";
import { logger } from "../../utils/logger";
import * as reportUsecase from "../../usecase/report";

import createReportTargetControllerFactory from "./createReportTarget.controller";
import listReportTargetsControllerFactory from "./listReportTargets.controller";
import getReportTargetByIdControllerFactory from "./getReportTargetById.controller";
import updateReportTargetControllerFactory from "./updateReportTarget.controller";
import deleteReportTargetControllerFactory from "./deleteReportTarget.controller";
import replaceReportPeriodsControllerFactory from "./replaceReportPeriods.controller";
import getReportAchievementControllerFactory from "./getReportAchievement.controller";
import getReportProjectSummaryControllerFactory from "./getReportProjectSummary.controller";
import getReportMonthsControllerFactory from "./getReportMonths.controller";
import getReportQuartersControllerFactory from "./getReportQuarters.controller";
import getReportDashboardControllerFactory from "./getReportDashboard.controller";
import getReportMonthByNumberControllerFactory from "./getReportMonthByNumber.controller";
import getReportProjectDetailsControllerFactory from "./getReportProjectDetails.controller";
import getReportExportControllerFactory from "./getReportExport.controller";
import getReportProjectExportControllerFactory from "./getReportProjectExport.controller";
import createSalesTargetControllerFactory from "./createSalesTarget.controller";
import updateSalesTargetControllerFactory from "./updateSalesTarget.controller";
import deleteSalesTargetControllerFactory from "./deleteSalesTarget.controller";
import listSalesTargetsControllerFactory from "./listSalesTargets.controller";
import listSalesTargetSummaryControllerFactory from "./listSalesTargetSummary.controller";
import getSalesTargetAchievementControllerFactory from "./getSalesTargetAchievement.controller";
import getSalesTargetOrdersControllerFactory from "./getSalesTargetOrders.controller";
import getSalesTargetInvoicesControllerFactory from "./getSalesTargetInvoices.controller";

const dependencies = {
  ...reportUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
};

export const createReportTarget = createReportTargetControllerFactory(dependencies);
export const listReportTargets = listReportTargetsControllerFactory(dependencies);
export const getReportTargetById = getReportTargetByIdControllerFactory(dependencies);
export const updateReportTarget = updateReportTargetControllerFactory(dependencies);
export const deleteReportTarget = deleteReportTargetControllerFactory(dependencies);
export const replaceReportPeriods = replaceReportPeriodsControllerFactory(dependencies);
export const getReportAchievement = getReportAchievementControllerFactory(dependencies);
export const getReportProjectSummary = getReportProjectSummaryControllerFactory(dependencies);
export const getReportMonths = getReportMonthsControllerFactory(dependencies);
export const getReportQuarters = getReportQuartersControllerFactory(dependencies);
export const getReportDashboard = getReportDashboardControllerFactory(dependencies);
export const getReportMonthByNumber = getReportMonthByNumberControllerFactory(dependencies);
export const getReportProjectDetails = getReportProjectDetailsControllerFactory(dependencies);
export const getReportExport = getReportExportControllerFactory(dependencies);
export const getReportProjectExport = getReportProjectExportControllerFactory(dependencies);
export const createSalesTarget = createSalesTargetControllerFactory(dependencies);
export const updateSalesTarget = updateSalesTargetControllerFactory(dependencies);
export const deleteSalesTarget = deleteSalesTargetControllerFactory(dependencies);
export const listSalesTargets = listSalesTargetsControllerFactory(dependencies);
export const listSalesTargetSummary = listSalesTargetSummaryControllerFactory(dependencies);
export const getSalesTargetAchievement = getSalesTargetAchievementControllerFactory(dependencies);
export const getSalesTargetOrders = getSalesTargetOrdersControllerFactory(dependencies);
export const getSalesTargetInvoices = getSalesTargetInvoicesControllerFactory(dependencies);
