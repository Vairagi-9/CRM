import { userDeviceModel, notificationModel } from '../../models';
import { sendToDevices } from '../../utils/notificationService';
import { logger } from '../../utils/logger';

interface SendNotificationInput {
  userId: string;
  title: string;
  body: string;
  data?: any;
}

export const sendNotificationUsecase = async (input: SendNotificationInput) => {
  const { userId, title, body, data } = input;

  // 1. Store in DB
  const notification = await notificationModel.create(userId, title, body, data);
  logger.info(`Notification stored for user ${userId}: ${title}`);

  // 2. Get device tokens
  const tokens = await userDeviceModel.findByUserId(userId);

  // 3. Send push if any tokens
  if (tokens.length) {
    const result = await sendToDevices(tokens, {
      title,
      body,
      data: data ? { ...data, notificationId: notification?.id } : undefined,
    });

    if (result.invalidTokens.length) {
      await userDeviceModel.deleteByTokens(result.invalidTokens);
      logger.warn(`Removed ${result.invalidTokens.length} invalid FCM tokens for user ${userId}`);
    }

    logger.info(`Push dispatch result for user ${userId}`, {
      successCount: result.successCount,
      failureCount: result.failureCount,
      tokenCount: tokens.length,
    });
  }

  return notification;
};
