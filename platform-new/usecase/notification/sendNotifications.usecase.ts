import { logger } from '../../utils/logger';
import { sendNotificationUsecase } from './sendNotification.usecase';

interface SendNotificationsInput {
  userIds: string[];
  title: string;
  body: string;
  data?: Record<string, unknown>;
  excludeUserId?: string;
}

export const sendNotificationsUsecase = async (input: SendNotificationsInput) => {
  const uniqueUserIds = [...new Set(
    (input.userIds || [])
      .map((userId) => String(userId || '').trim())
      .filter(Boolean)
      .filter((userId) => userId !== input.excludeUserId)
  )];

  if (!uniqueUserIds.length) {
    return [];
  }

  const results = await Promise.allSettled(
    uniqueUserIds.map((userId) =>
      sendNotificationUsecase({
        userId,
        title: input.title,
        body: input.body,
        data: input.data,
      })
    )
  );

  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      logger.error(`Failed to send notification to user ${uniqueUserIds[index]}`, result.reason);
    }
  });

  return results
    .filter((result): result is PromiseFulfilledResult<any> => result.status === 'fulfilled')
    .map((result) => result.value)
    .filter(Boolean);
};
