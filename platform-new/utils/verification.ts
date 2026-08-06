import crypto from 'crypto';
import { redis } from '../config/redis';

const VERIFICATION_TOKEN_EXPIRY = 24 * 60 * 60; // 24 hours in seconds

export const generateVerificationToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

export const storeVerificationToken = async (
  userId: string,
  email: string,
  token: string
): Promise<void> => {
  const redisKey = `verify:${token}`;
  const tokenData = {
    userId,
    email,
    expiresAt: new Date(Date.now() + VERIFICATION_TOKEN_EXPIRY * 1000).toISOString(),
  };

  await redis.setex(redisKey, VERIFICATION_TOKEN_EXPIRY, JSON.stringify(tokenData));
};

export const getVerificationTokenData = async (token: string): Promise<any | null> => {
  const redisKey = `verify:${token}`;
  const data = await redis.get(redisKey);

  if (!data) return null;

  return JSON.parse(data);
};

export const deleteVerificationToken = async (token: string): Promise<void> => {
  const redisKey = `verify:${token}`;
  await redis.del(redisKey);
};

export const confirmVerificationToken = async (token: string): Promise<void> => {
  const verifyKey = `verify:${token}`;
  const confirmedKey = `verify:confirmed:${token}`;

  const ttl = await redis.ttl(verifyKey);
  if (ttl > 0) {
    await redis.setex(confirmedKey, ttl, '1');
    return;
  }

  const tokenData = await getVerificationTokenData(token);
  if (!tokenData?.expiresAt) {
    return;
  }

  const remainingSeconds = Math.max(
    1,
    Math.floor((new Date(tokenData.expiresAt).getTime() - Date.now()) / 1000)
  );
  await redis.setex(confirmedKey, remainingSeconds, '1');
};

export const isVerificationConfirmed = async (token: string): Promise<boolean> => {
  const confirmedKey = `verify:confirmed:${token}`;
  const value = await redis.get(confirmedKey);
  return value === '1';
};

export const deleteVerificationConfirmation = async (token: string): Promise<void> => {
  const confirmedKey = `verify:confirmed:${token}`;
  await redis.del(confirmedKey);
};

export const generateVerificationLink = (token: string, baseUrl: string): string => {
  return `${baseUrl}/verify-email/${token}`;
};
