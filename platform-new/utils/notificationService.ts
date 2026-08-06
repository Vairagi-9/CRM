import admin from '../config/firebaseAdmin';
import { initializeFirebaseAdmin } from '../config/firebaseAdmin';
import { logger } from './logger';

interface NotificationPayload {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

interface PushSendResult {
  successCount: number;
  failureCount: number;
  invalidTokens: string[];
}

const toFirebaseData = (data?: Record<string, unknown>) => {
  if (!data) return undefined;

  return Object.entries(data).reduce<Record<string, string>>((acc, [key, value]) => {
    if (value === undefined || value === null) return acc;
    acc[key] = typeof value === 'string' ? value : JSON.stringify(value);
    return acc;
  }, {});
};

export async function sendToDevice(token: string, payload: NotificationPayload): Promise<void> {
  if (!initializeFirebaseAdmin()) {
    logger.warn('Skipping push notification because Firebase Admin SDK is not configured');
    return;
  }

  try {
    const message = {
      token,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: toFirebaseData(payload.data),
      apns: { payload: { aps: { sound: 'default' } } },
      android: { priority: 'high' as const },
    };
    await admin.messaging().send(message);
    logger.debug(`Notification sent to token ${token}`);
  } catch (error) {
    logger.error(`Failed to send notification to token ${token}`, error);
    // Optionally handle invalid tokens (e.g., remove from DB)
  }
}

const isInvalidTokenError = (code?: string) =>
  code === 'messaging/registration-token-not-registered' ||
  code === 'messaging/invalid-registration-token';

export async function sendToDevices(
  tokens: string[],
  payload: NotificationPayload,
): Promise<PushSendResult> {
  if (!tokens.length) {
    return {
      successCount: 0,
      failureCount: 0,
      invalidTokens: [],
    };
  }

  if (!initializeFirebaseAdmin()) {
    logger.warn('Skipping push notification because Firebase Admin SDK is not configured');
    return {
      successCount: 0,
      failureCount: tokens.length,
      invalidTokens: [],
    };
  }

  const messages = tokens.map(token => ({
    token,
    notification: {
      title: payload.title,
      body: payload.body,
    },
    data: toFirebaseData(payload.data),
  }));

  try {
    const response = await admin.messaging().sendEach(messages);
    const invalidTokens: string[] = [];

    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        logger.warn(`Failed to send to token ${tokens[idx]}`, resp.error);

        if (isInvalidTokenError(resp.error?.code)) {
          invalidTokens.push(tokens[idx]);
        }
      }
    });

    return {
      successCount: response.successCount,
      failureCount: response.failureCount,
      invalidTokens,
    };
  } catch (error) {
    logger.error('Failed to send batch notifications', error);
    return {
      successCount: 0,
      failureCount: tokens.length,
      invalidTokens: [],
    };
  }
}
