import { logger } from "../../utils/logger";
import { AuthorizationError } from "../../utils/errors";
import { cacheGet, cacheSet } from "../../config/redis";
import { userModel, orderModel, invoiceModel, testingDeviceModel, leadModel, followUpModel } from "../../models";
import { getCompanySummaryUsecase } from "../company";
import { getProjectBoardUsecase, listProjectsUsecase } from "../project";
import { listTasksUsecase } from "../task";
import { getTaskStatisticsUsecase } from "../task";
import { getActivityStatisticsUsecase, listRecentActivitiesDashboardUsecase } from "../activity";
import { listTicketsUsecase } from "../ticket";
import { getTicketStatisticsUsecase } from "../ticket";
import { getOrderSummaryUsecase, listOrdersUsecase } from "../order";
import { getInvoiceSummaryUsecase, listInvoicesUsecase } from "../invoice";
import {
  getReportDashboardUsecase,
  listReportTargetsUsecase,
  listSalesTargetSummaryUsecase,
} from "../report";
import getDashboardSummaryUsecaseFactory from "./getDashboardSummary.usecase";

export const getDashboardSummaryUsecase = getDashboardSummaryUsecaseFactory({
  userModel,
  orderModel,
  invoiceModel,
  testingDeviceModel,
  leadModel,
  followUpModel,
  getCompanySummaryUsecase,
  getProjectBoardUsecase,
  listProjectsUsecase,
  listTasksUsecase,
  getTaskStatisticsUsecase,
  getActivityStatisticsUsecase,
  listRecentActivitiesDashboardUsecase,
  listTicketsUsecase,
  getTicketStatisticsUsecase,
  getOrderSummaryUsecase,
  listOrdersUsecase,
  getInvoiceSummaryUsecase,
  listInvoicesUsecase,
  getReportDashboardUsecase,
  listReportTargetsUsecase,
  listSalesTargetSummaryUsecase,
  cacheGet,
  cacheSet,
  AuthorizationError,
  logger,
});
