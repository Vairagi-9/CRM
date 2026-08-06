import { userModel, AuthModel, documentModel } from '../../models';
import { getPaginationMeta } from '../../utils/pagination';
import { AuthorizationError, NotFoundError, ValidationError } from '../../utils/errors';
import { logger } from '../../utils/logger';
import { cacheDelByPattern } from '../../config/redis';
import { sendEmail, emailTemplates } from '../../config/email';
import { generateVerificationToken, storeVerificationToken, generateVerificationLink } from '../../utils/verification';
import { deleteS3Object } from '../../utils/s3';

import createUserUsecaseFactory from './create-user.usecase';
import getUsersUsecaseFactory from './get-users.usecase';
import getUserByIdUsecaseFactory from './get-user-by-id.usecase';
import getProfileUsecaseFactory from './get-profile.usecase';
import updateUserUsecaseFactory from './update-user.usecase';
import bulkDeleteUsersUsecaseFactory from './bulk-delete-users.usecase';
import toggleUserStatusUsecaseFactory from './toggle-user-status.usecase';
import toggleUserEmailSentUsecaseFactory from './toggle-user-email-sent.usecase';
import getMyReporteesUsecaseFactory from './get-my-reportees.usecase';

const shared = {
  userModel,
  AuthModel,
  documentModel,
  getPaginationMeta,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
  cacheDelByPattern,
  deleteS3Object,
  sendEmail,
  emailTemplates,
  generateVerificationToken,
  storeVerificationToken,
  generateVerificationLink,
};

export const createUserUsecase = createUserUsecaseFactory(shared);
export const getUsersUsecase = getUsersUsecaseFactory(shared);
export const getUserByIdUsecase = getUserByIdUsecaseFactory(shared);
export const getProfileUsecase = getProfileUsecaseFactory(shared);
export const updateUserUsecase = updateUserUsecaseFactory(shared);
export const bulkDeleteUsersUsecase = bulkDeleteUsersUsecaseFactory(shared);
export const toggleUserStatusUsecase = toggleUserStatusUsecaseFactory(shared);
export const toggleUserEmailSentUsecase = toggleUserEmailSentUsecaseFactory(shared);
export const getMyReporteesUsecase = getMyReporteesUsecaseFactory(shared);
