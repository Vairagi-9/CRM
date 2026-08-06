import { ExpressValidatorWrapper } from '../validator/express-validator-wrapper';
import loginEntityFactory from './login.entity';
import forgotPasswordEntityFactory from './forgotPassword.entity';
import resetPasswordEntityFactory from './resetPassword.entity';
import refreshTokenEntityFactory from './refreshToken.entity';
import verifyEmailEntityFactory from './verifyEmail.entity';
import setNewPasswordEntityFactory from './setNewPassword.entity';
import setPasswordEntityFactory from './setPassword.entity';
import resendVerificationEntityFactory from './resendVerification.entity';

const ExpressValidator = ExpressValidatorWrapper;

export const loginEntity = loginEntityFactory(ExpressValidator);
export const forgotPasswordEntity = forgotPasswordEntityFactory(ExpressValidator);
export const resetPasswordEntity = resetPasswordEntityFactory(ExpressValidator);
export const refreshTokenEntity = refreshTokenEntityFactory(ExpressValidator);
export const verifyEmailEntity = verifyEmailEntityFactory(ExpressValidator);
export const setNewPasswordEntity = setNewPasswordEntityFactory(ExpressValidator);
export const setPasswordEntity = setPasswordEntityFactory(ExpressValidator);
export const resendVerificationEntity = resendVerificationEntityFactory(ExpressValidator);
