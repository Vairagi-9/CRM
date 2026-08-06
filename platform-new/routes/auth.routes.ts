import { Router } from 'express';
import { authenticate, validate, authLimiter, passwordResetLimiter } from '../middleware';
import {
  login,
  forgotPassword,
  resetPassword,
  refreshToken,
  verifyEmail,
  setNewPassword,
  setPassword,
  resendVerification,
  logout,
} from '../controller/auth';
import {
  loginEntity,
  forgotPasswordEntity,
  resetPasswordEntity,
  refreshTokenEntity,
  verifyEmailEntity,
  setNewPasswordEntity,
  setPasswordEntity,
  resendVerificationEntity,
} from '../entities/auth';

const router = Router();

router.post('/login',
  // authLimiter,
  validate(loginEntity),
  login
);

router.post('/forgot-password',
  // passwordResetLimiter,
  validate(forgotPasswordEntity),
  forgotPassword
);

router.post('/reset-password/:token',
  // passwordResetLimiter,
  validate(resetPasswordEntity),
  resetPassword
);

router.post('/refresh-token',
  // authLimiter,
  validate(refreshTokenEntity),
  refreshToken
);

router.get('/verify-email/:token',
  validate(verifyEmailEntity),
  verifyEmail
);

router.post('/set-password',
  // authLimiter,
  validate(setPasswordEntity),
  setPassword
);

router.post('/resend-verification',
  // authLimiter,
  validate(resendVerificationEntity),
  resendVerification
);

router.post('/set-new-password',
  authenticate,
  validate(setNewPasswordEntity),
  setNewPassword
);

router.post('/logout',
  authenticate,
  logout
);

export default router;
