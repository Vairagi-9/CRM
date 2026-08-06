import { userDeviceModel } from '../../models';

export const registerTokenUsecase = async (
  userId: string,
  fcmToken: string
) => {
  const normalizedToken = String(fcmToken || '').trim();

  if (!normalizedToken) {
    throw new Error('FCM token is required');
  }

  return await userDeviceModel.create(userId, normalizedToken);
};
