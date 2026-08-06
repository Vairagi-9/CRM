const verifyEmailUsecase = ({ AuthModel, getVerificationTokenData, deleteVerificationToken, confirmVerificationToken, ValidationError, NotFoundError }: any) => {
  return async ({ token }: any): Promise<void> => {
    const tokenData = await getVerificationTokenData(token);

    if (!tokenData) {
      throw new ValidationError('Invalid or expired verification token');
    }

    if (new Date() > new Date(tokenData.expiresAt)) {
      await deleteVerificationToken(token);
      throw new ValidationError('Verification token has expired');
    }

    const user = await AuthModel.findById(tokenData.userId);
    if (!user || !user.id) {
      throw new NotFoundError('User');
    }

    if (!user.verifyEmailToken || user.verifyEmailToken !== token) {
      throw new ValidationError('Invalid verification token');
    }

    await confirmVerificationToken(token);
  };
};

export default verifyEmailUsecase;
