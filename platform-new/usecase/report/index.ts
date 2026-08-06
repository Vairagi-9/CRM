import { reportModel, userModel } from "../../models";
import { Database } from "../../config/db";
import { getPaginationMeta } from "../../utils/pagination";
import { logger } from "../../utils/logger";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from "../../utils/errors";
import { sendNotificationUsecase } from "../notification";
import createReportTargetUsecaseFactory from "./createReportTarget.usecase";
import listReportTargetsUsecaseFactory from "./listReportTargets.usecase";
import getReportTargetByIdUsecaseFactory from "./getReportTargetById.usecase";
import updateReportTargetUsecaseFactory from "./updateReportTarget.usecase";
import deleteReportTargetUsecaseFactory from "./deleteReportTarget.usecase";
import replaceReportPeriodsUsecaseFactory from "./replaceReportPeriods.usecase";
import getReportAchievementUsecaseFactory from "./getReportAchievement.usecase";
import getReportProjectSummaryUsecaseFactory from "./getReportProjectSummary.usecase";
import getReportMonthsUsecaseFactory from "./getReportMonths.usecase";
import getReportQuartersUsecaseFactory from "./getReportQuarters.usecase";
import getReportDashboardUsecaseFactory from "./getReportDashboard.usecase";
import getReportMonthByNumberUsecaseFactory from "./getReportMonthByNumber.usecase";
import getReportProjectDetailsUsecaseFactory from "./getReportProjectDetails.usecase";
import getReportExportUsecaseFactory from "./getReportExport.usecase";
import getReportProjectExportUsecaseFactory from "./getReportProjectExport.usecase";
import createSalesTargetUsecaseFactory from "./createSalesTarget.usecase";
import updateSalesTargetUsecaseFactory from "./updateSalesTarget.usecase";
import deleteSalesTargetUsecaseFactory from "./deleteSalesTarget.usecase";
import listSalesTargetsUsecaseFactory from "./listSalesTargets.usecase";
import listSalesTargetSummaryUsecaseFactory from "./listSalesTargetSummary.usecase";
import getSalesTargetAchievementUsecaseFactory from "./getSalesTargetAchievement.usecase";
import getSalesTargetOrdersUsecaseFactory from "./getSalesTargetOrders.usecase";
import getSalesTargetInvoicesUsecaseFactory from "./getSalesTargetInvoices.usecase";

export const createReportTargetUsecase = createReportTargetUsecaseFactory({
  reportModel,
  AuthorizationError,
  ValidationError,
  ConflictError,
  logger,
});

export const listReportTargetsUsecase = listReportTargetsUsecaseFactory({
  reportModel,
  getPaginationMeta,
  logger,
});

export const getReportTargetByIdUsecase = getReportTargetByIdUsecaseFactory({
  reportModel,
  NotFoundError,
});

export const updateReportTargetUsecase = updateReportTargetUsecaseFactory({
  reportModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  ConflictError,
  logger,
});

export const deleteReportTargetUsecase = deleteReportTargetUsecaseFactory({
  reportModel,
  AuthorizationError,
  NotFoundError,
  logger,
});

export const replaceReportPeriodsUsecase = replaceReportPeriodsUsecaseFactory({
  reportModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
});

export const getReportAchievementUsecase = getReportAchievementUsecaseFactory({
  reportModel,
  NotFoundError,
});

export const getReportProjectSummaryUsecase = getReportProjectSummaryUsecaseFactory({
  reportModel,
  getPaginationMeta,
  NotFoundError,
});

export const getReportMonthsUsecase = getReportMonthsUsecaseFactory({
  reportModel,
  NotFoundError,
});

export const getReportQuartersUsecase = getReportQuartersUsecaseFactory({
  reportModel,
  NotFoundError,
});

export const getReportDashboardUsecase = getReportDashboardUsecaseFactory({
  reportModel,
  NotFoundError,
});

export const getReportMonthByNumberUsecase = getReportMonthByNumberUsecaseFactory({
  reportModel,
  NotFoundError,
});

export const getReportProjectDetailsUsecase = getReportProjectDetailsUsecaseFactory({
  reportModel,
  NotFoundError,
});

export const getReportExportUsecase = getReportExportUsecaseFactory({
  reportModel,
  NotFoundError,
});

export const getReportProjectExportUsecase = getReportProjectExportUsecaseFactory({
  reportModel,
  NotFoundError,
});

export const createSalesTargetUsecase = createSalesTargetUsecaseFactory({
  Database,
  reportModel,
  userModel,
  sendNotificationUsecase,
  AuthorizationError,
  ValidationError,
  ConflictError,
  NotFoundError,
  logger,
});

export const updateSalesTargetUsecase = updateSalesTargetUsecaseFactory({
  reportModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  ConflictError,
  logger,
});

export const deleteSalesTargetUsecase = deleteSalesTargetUsecaseFactory({
  reportModel,
  AuthorizationError,
  NotFoundError,
  logger,
});

export const listSalesTargetsUsecase = listSalesTargetsUsecaseFactory({
  reportModel,
  getPaginationMeta,
  AuthorizationError,
});

export const listSalesTargetSummaryUsecase = listSalesTargetSummaryUsecaseFactory({
  reportModel,
  getPaginationMeta,
  AuthorizationError,
});


export const getSalesTargetAchievementUsecase = getSalesTargetAchievementUsecaseFactory({
  reportModel,
  AuthorizationError,
  NotFoundError,
});

export const getSalesTargetOrdersUsecase = getSalesTargetOrdersUsecaseFactory({
  reportModel,
  getPaginationMeta,
  AuthorizationError,
  NotFoundError,
});

export const getSalesTargetInvoicesUsecase = getSalesTargetInvoicesUsecaseFactory({
  reportModel,
  getPaginationMeta,
  AuthorizationError,
  NotFoundError,
});
