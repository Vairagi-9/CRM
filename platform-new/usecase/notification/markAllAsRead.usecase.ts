import { notificationModel } from '../../models';

export const markAllAsReadUsecase = async (userId: string) => {
  return await notificationModel.markAllAsRead(userId);
};
