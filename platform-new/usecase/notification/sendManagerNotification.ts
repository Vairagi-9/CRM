const sendManagerNotification = async ({
  actorUserId,
  userModel,
  sendNotificationsUsecase,
  title,
  body,
  data,
  existingRecipientIds = [],
  logger,
}: {
  actorUserId: string;
  userModel: any;
  sendNotificationsUsecase: any;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  existingRecipientIds?: string[];
  logger?: any;
}): Promise<void> => {
  try {
    if (!actorUserId) return;

    const actor = await userModel.getUserById(actorUserId);
    const managerId = actor?.managerId;

    if (!managerId) return;
    if (managerId === actorUserId) return;
    if (existingRecipientIds.includes(managerId)) return;

    const actorName =
      actor?.fullName?.trim() ||
      [actor?.firstName, actor?.lastName].filter(Boolean).join(' ').trim() ||
      actor?.email ||
      'A team member';

    const resolvedBody = body.replaceAll('{actorName}', actorName);

    await sendNotificationsUsecase({
      userIds: [managerId],
      title,
      body: resolvedBody,
      data,
      excludeUserId: actorUserId,
    });
  } catch (err: any) {
    logger?.warn?.('Failed to send manager notification', {
      actorUserId,
      error: err?.message,
    });
  }
};

export default sendManagerNotification;
