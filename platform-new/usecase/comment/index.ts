import { logger } from '../../utils/logger';
import { NotFoundError, AuthorizationError, ValidationError } from '../../utils/errors';
import { activityModel, ticketModel, projectModel, commentModel, userModel, documentModel, announcementModel, followUpModel, contactModel, fileContactModel, leadModel, taskModel } from '../../models';
import { getPaginationMeta } from '../../utils/pagination';
import { sendNotificationsUsecase } from '../notification';
import createCommentUsecaseFactory from './createComment.usecase';
import listCommentsUsecaseFactory from './listComments.usecase';
import notifyProjectMembersUsecaseFactory from './notifyProjectMembers.usecase';
import updateCommentUsecaseFactory from './updateComment.usecase';
import createCommentOfIntellisolarUsecaseFactory from './create-comment-of-intellisolar.usecase';
import updateCommentOfIntellisolarUsecaseFactory from './update-comment-of-intellisolar.usecase';

const shared = {
  commentModel,
  documentModel,
  activityModel,
  ticketModel,
  announcementModel,
  followUpModel,
  projectModel,
  taskModel,
  contactModel,
  fileContactModel,
  leadModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  userModel,
  sendNotificationsUsecase,
  logger,
};

export const createCommentUsecase = createCommentUsecaseFactory(shared);
export const listCommentsUsecase = listCommentsUsecaseFactory({
  ...shared,
  getPaginationMeta,
});
export const notifyProjectMembersUsecase = notifyProjectMembersUsecaseFactory({
  projectModel,
  sendNotificationsUsecase,
});
export const updateCommentUsecase = updateCommentUsecaseFactory(shared);
export const createCommentOfIntellisolarUsecase = createCommentOfIntellisolarUsecaseFactory(shared);
export const updateCommentOfIntellisolarUsecase = updateCommentOfIntellisolarUsecaseFactory(shared);
