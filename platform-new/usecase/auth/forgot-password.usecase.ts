const forgotPasswordUsecase = ({ AuthModel, generateResetToken, sendEmail, emailTemplates, redis, ValidationError, logger }: any) => {
  return async ({ email, baseUrl }: any): Promise<void> => {
    const rateKey = `forgot_password:${String(email).toLowerCase()}`;
    const requests = await redis.get(rateKey);

    if (requests && parseInt(requests) >= 3) {
      const ttl = await redis.ttl(rateKey);
      throw new ValidationError(`Too many requests. Try again in ${Math.ceil(ttl / 60)} minutes`);
    }

    const user = await AuthModel.findByEmail(email);

    if (!user || !user.id) {
      throw new ValidationError("No account found with this email address");
    }

      const resetToken = generateResetToken();
      const expiry = new Date();
      expiry.setHours(expiry.getHours() + 1);

      await AuthModel.setResetToken(user.email, resetToken, expiry);

      const redisKey = `reset:${resetToken}`;
      await redis.setex(
        redisKey,
        3600,
        JSON.stringify({
          userId: user.id,
          email: user.email,
          expiresAt: expiry.toISOString(),
        })
      );

      const resetLink = `${baseUrl}/reset-password?token=${resetToken}`;
      const emailContent = emailTemplates.forgotPassword(resetLink);

      sendEmail({
        to: email,
        subject: emailContent.subject,
        html: emailContent.html,
      }).catch((err: any) => logger.error('Failed to send password reset email', { error: err?.message }));

    await redis.incr(rateKey);
    await redis.expire(rateKey, 3600);
  };
};

export default forgotPasswordUsecase;
