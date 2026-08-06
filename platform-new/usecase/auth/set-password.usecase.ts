const setPasswordUsecase = ({ AuthModel, hashPassword, validatePasswordStrength, getVerificationTokenData, deleteVerificationToken, isVerificationConfirmed, deleteVerificationConfirmation, ValidationError, NotFoundError, sendEmail, emailTemplates, logger }: any) => {
  return async ({ token, newPassword }: any) => {
    validatePasswordStrength(newPassword);

    const tokenData = await getVerificationTokenData(token);
    if (!tokenData) {
      throw new ValidationError('Invalid or expired verification token');
    }

    if (new Date() > new Date(tokenData.expiresAt)) {
      await deleteVerificationToken(token);
      await deleteVerificationConfirmation(token);
      throw new ValidationError('Verification token has expired');
    }

    const confirmed = await isVerificationConfirmed(token);
    if (!confirmed) {
      throw new ValidationError('Please verify your email before setting a password');
    }

    const user = await AuthModel.findById(tokenData.userId);
    if (!user || !user.id) {
      throw new NotFoundError('User');
    }

    if (!user.verifyEmailToken || user.verifyEmailToken !== token) {
      throw new ValidationError('Invalid verification token');
    }

    const hashedPassword = await hashPassword(newPassword);
    await AuthModel.updatePasswordAndVerify(user.id, hashedPassword);

    await deleteVerificationToken(token);
    await deleteVerificationConfirmation(token);

    if (user.email) {
      sendEmail({
        to: user.email,
        subject: emailTemplates.emailVerified().subject,
        html: emailTemplates.emailVerified().html,
      }).catch((err: any) => logger.error('Failed to send verification success email', { error: err?.message }));
    }

    return { message: 'Email verified and password set successfully. You can now login.' };
  };
};

export default setPasswordUsecase;
