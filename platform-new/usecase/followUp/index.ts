import { contactModel, fileContactModel, followUpModel, leadModel, notificationModel, userModel } from "../../models";
import { getPaginationMeta } from "../../utils/pagination";
import { logger } from "../../utils/logger";
import {
  AuthorizationError,
  NotFoundError,
  ValidationError,
} from "../../utils/errors";
import createFollowUpUsecaseFactory from "./createFollowUp.usecase";
import listContactFollowUpsUsecaseFactory from "./listContactFollowUps.usecase";
import getFollowUpByIdUsecaseFactory from "./getFollowUpById.usecase";
import listMyFollowUpsUsecaseFactory from "./listMyFollowUps.usecase";
import sendFollowUpReminderNotificationsUsecaseFactory from "./sendFollowUpReminderNotifications.usecase";
import { sendNotificationUsecase, sendNotificationsUsecase } from "../notification";

const shared = {
  followUpModel,
  contactModel,
  fileContactModel,
  leadModel,
  userModel,
  NotFoundError,
  ValidationError,
  AuthorizationError,
  logger,
};

export const createFollowUpUsecase = createFollowUpUsecaseFactory({
  ...shared,
  sendNotificationsUsecase,
});
export const listContactFollowUpsUsecase = listContactFollowUpsUsecaseFactory({
  ...shared,
  getPaginationMeta,
});
export const getFollowUpByIdUsecase = getFollowUpByIdUsecaseFactory(shared);
export const listMyFollowUpsUsecase = listMyFollowUpsUsecaseFactory({
  ...shared,
  getPaginationMeta,
});
export const sendFollowUpReminderNotificationsUsecase = sendFollowUpReminderNotificationsUsecaseFactory({
  followUpModel,
  notificationModel,
  sendNotificationUsecase,
  logger,
});
