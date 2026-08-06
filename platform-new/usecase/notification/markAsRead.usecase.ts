import { notificationModel } from '../../models';

export const markAsReadUsecase = async (id: string, userId: string) => {
  return await notificationModel.markAsRead(id, userId);
};