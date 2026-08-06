import { ApiResponseHandler } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import { redis } from '../../config/redis';
import { userModel } from '../../models';
import * as authUsecase from '../../usecase/auth';

import loginController from './login.controller';
import forgotPasswordController from './forgot-password.controller';
import resetPasswordController from './reset-password.controller';
import refreshTokenController from './refresh-token.controller';
import verifyEmailController from './verify-email.controller';
import setNewPasswordController from './set-new-password.controller';
import setPasswordController from './set-password.controller';
import resendVerificationController from './resend-verification.controller';
import logoutController from './logout.controller';

const dependencies = {
  ...authUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
  redis,
  userModel,
};

export const login = loginController(dependencies);
export const forgotPassword = forgotPasswordController(dependencies);
export const resetPassword = resetPasswordController(dependencies);
export const refreshToken = refreshTokenController(dependencies);
export const verifyEmail = verifyEmailController(dependencies);
export const setNewPassword = setNewPasswordController(dependencies);
export const setPassword = setPasswordController(dependencies);
export const resendVerification = resendVerificationController(dependencies);
export const logout = logoutController(dependencies);
