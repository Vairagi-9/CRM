import { ApiResponseHandler } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import { getPaginationParams } from '../../utils/pagination';
import * as announcementUsecase from '../../usecase/announcement';
import createAnnouncementController from './createAnnouncement.controller';
import getAnnouncementByIdController from './getAnnouncementById.controller';
import listAnnouncementsController from './listAnnouncements.controller';
import updateAnnouncementController from './updateAnnouncement.controller';

const dependencies = {
  ...announcementUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
  getPaginationParams,
};

export const createAnnouncement = createAnnouncementController(dependencies);
export const getAnnouncementById = getAnnouncementByIdController(dependencies);
export const listAnnouncements = listAnnouncementsController(dependencies);
export const updateAnnouncement = updateAnnouncementController(dependencies);
