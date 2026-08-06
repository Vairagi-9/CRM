const resendVerificationUsecase = ({ AuthModel, generateVerificationToken, storeVerificationToken, generateVerificationLink, sendEmail, emailTemplates, redis, ValidationError, logger }: any) => {
  return async ({ email }: any) => {
    const rateKey = `resend_verification:${String(email).toLowerCase()}`;
    const requests = await redis.get(rateKey);

    if (requests && parseInt(requests) >= 3) {
      const ttl = await redis.ttl(rateKey);
      throw new ValidationError(`Too many requests. Try again in ${Math.ceil(ttl / 60)} minutes`);
    }

    const user = await AuthModel.findByEmail(email);
    if (!user || !user.id) {
      return { message: 'If your email is registered, a verification link will be sent.' };
    }

    if (user.password) {
      return { message: 'If your email is registered, a verification link will be sent.' };
    }

    const verificationToken = generateVerificationToken();
    await storeVerificationToken(user.id, user.email, verificationToken);

    await AuthModel.setVerificationToken(user.id, verificationToken);

    const baseUrl = process.env.FRONTEND_URL as string;
    const verificationLink = generateVerificationLink(verificationToken, baseUrl);

    const template = emailTemplates.resendVerification(user.firstName || 'there', verificationLink);
    sendEmail({ to: user.email, subject: template.subject, html: template.html })
      .catch((err: any) => logger.error('Failed to resend verification email', { error: err?.message }));

    await redis.incr(rateKey);
    await redis.expire(rateKey, 3600);

    return { message: 'If your email is registered, a verification link will be sent.' };
  };
};

export default resendVerificationUsecase;
