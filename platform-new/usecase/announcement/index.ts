import { announcementModel, documentModel, userModel } from '../../models';
import { sendNotificationsUsecase } from '../notification';
import { logger } from '../../utils/logger';
import { AuthorizationError, NotFoundError, ValidationError } from '../../utils/errors';
import { getPaginationMeta } from '../../utils/pagination';
import createAnnouncementUsecaseFactory from './createAnnouncement.usecase';
import getAnnouncementByIdUsecaseFactory from './getAnnouncementById.usecase';
import listAnnouncementsUsecaseFactory from './listAnnouncements.usecase';
import updateAnnouncementUsecaseFactory from './updateAnnouncement.usecase';

const shared = {
  announcementModel,
  documentModel,
  userModel,
  sendNotificationsUsecase,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
};

export const createAnnouncementUsecase = createAnnouncementUsecaseFactory(shared);
export const getAnnouncementByIdUsecase = getAnnouncementByIdUsecaseFactory(shared);
export const listAnnouncementsUsecase = listAnnouncementsUsecaseFactory({
  ...shared,
  getPaginationMeta,
});
export const updateAnnouncementUsecase = updateAnnouncementUsecaseFactory(shared);
