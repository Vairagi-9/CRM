import { notificationModel } from '../../models';

export const getUserNotificationsUsecase = async (
  userId: string,
  page: number = 1,
  limit: number = 20,
  type?: string
) => {
  const offset = (page - 1) * limit;
  const notifications = await notificationModel.findByUserId(userId, limit, offset, type);
  const [unreadCount, total] = await Promise.all([
    notificationModel.countUnread(userId),
    notificationModel.countTotal(userId, type),
  ]);
  return { notifications, unreadCount, total, page, limit };
};