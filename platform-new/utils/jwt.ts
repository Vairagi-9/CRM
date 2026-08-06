import jwt from 'jsonwebtoken';
import { TokenPayload } from '../types/auth.types';
import { UserTokenPayload } from '../types/common.types';
import { AuthenticationError } from './errors';
import { redis } from '../config/redis';
import { v4 as uuidv4 } from 'uuid';

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
const ACCESS_TOKEN_EXPIRY = process.env.ACCESS_TOKEN_EXPIRY || '1d';
const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || '7d';
const SESSION_TTL = 7 * 24 * 60 * 60;

if (!ACCESS_TOKEN_SECRET || !REFRESH_TOKEN_SECRET) {
  throw new Error('ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must be set in environment variables');
}

export const generateTokens = async (payload: TokenPayload) => {
  const sessionId = uuidv4();
  const userPayload: UserTokenPayload = { ...payload, sessionId };

  const accessToken = jwt.sign(userPayload, ACCESS_TOKEN_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRY as jwt.SignOptions['expiresIn'],
  });

  const refreshToken = jwt.sign(
    { userId: payload.userId, sessionId },
    REFRESH_TOKEN_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY as jwt.SignOptions['expiresIn'] }
  );

  await redis.setex(
    `session:${payload.userId}:${sessionId}`,
    SESSION_TTL,
    JSON.stringify({ ...userPayload, createdAt: new Date().toISOString() })
  );

  return {
    accessToken,
    refreshToken,
    expiresIn: 24 * 60 * 60,
  };
};

export const verifyAccessToken = (token: string): UserTokenPayload => {
  try {
    return jwt.verify(token, ACCESS_TOKEN_SECRET) as UserTokenPayload;
  } catch {
    throw new AuthenticationError('Invalid or expired access token');
  }
};

export const verifyRefreshToken = async (token: string): Promise<{ userId: string; sessionId: string }> => {
  try {
    const decoded = jwt.verify(token, REFRESH_TOKEN_SECRET) as { userId: string; sessionId: string };

    const session = await redis.get(`session:${decoded.userId}:${decoded.sessionId}`);
    if (!session) throw new AuthenticationError('Session not found');

    return decoded;
  } catch (error) {
    if (error instanceof AuthenticationError) throw error;
    throw new AuthenticationError('Invalid or expired refresh token');
  }
};
