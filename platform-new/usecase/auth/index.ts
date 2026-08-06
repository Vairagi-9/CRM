import { AuthModel, userModel } from '../../models';
import { redis, cacheDelByPattern } from '../../config/redis';
import { sendEmail, emailTemplates } from '../../config/email';
import { comparePassword, hashPassword, generateResetToken, validatePasswordStrength } from '../../utils/password';
import { generateTokens, verifyAccessToken, verifyRefreshToken } from '../../utils/jwt';
import { ValidationError, AuthenticationError, NotFoundError } from '../../utils/errors';
import { logger } from '../../utils/logger';
import { generateVerificationToken, storeVerificationToken, generateVerificationLink, getVerificationTokenData, deleteVerificationToken, confirmVerificationToken, isVerificationConfirmed, deleteVerificationConfirmation,
} from '../../utils/verification';

import loginUsecaseFactory from './login.usecase';
import forgotPasswordUsecaseFactory from './forgot-password.usecase';
import resetPasswordUsecaseFactory from './reset-password.usecase';
import refreshTokenUsecaseFactory from './refresh-token.usecase';
import verifyEmailUsecaseFactory from './verify-email.usecase';
import setNewPasswordUsecaseFactory from './set-new-password.usecase';
import setPasswordUsecaseFactory from './set-password.usecase';
import resendVerificationUsecaseFactory from './resend-verification.usecase';

const shared = {
  AuthModel,
  userModel,
  redis,
  cacheDelByPattern,
  sendEmail,
  emailTemplates,
  comparePassword,
  hashPassword,
  generateResetToken,
  validatePasswordStrength,
  generateTokens,
  verifyAccessToken,
  verifyRefreshToken,
  ValidationError,
  AuthenticationError,
  NotFoundError,
  logger,
  generateVerificationToken,
  storeVerificationToken,
  generateVerificationLink,
  getVerificationTokenData,
  deleteVerificationToken,
  confirmVerificationToken,
  isVerificationConfirmed,
  deleteVerificationConfirmation,
};

export const loginUsecase = loginUsecaseFactory(shared);
export const forgotPasswordUsecase = forgotPasswordUsecaseFactory(shared);
export const resetPasswordUsecase = resetPasswordUsecaseFactory(shared);
export const refreshTokenUsecase = refreshTokenUsecaseFactory(shared);
export const verifyEmailUsecase = verifyEmailUsecaseFactory(shared);
export const setNewPasswordUsecase = setNewPasswordUsecaseFactory(shared);
export const setPasswordUsecase = setPasswordUsecaseFactory(shared);
export const resendVerificationUsecase = resendVerificationUsecaseFactory(shared);
