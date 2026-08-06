const getAssignedUserIds = (project: any): string[] =>
  Array.isArray(project?.assigned_to)
    ? project.assigned_to
        .map((assignedUser: any) => assignedUser?.id)
        .filter(Boolean)
    : [];

const getInvoiceNotificationRecipients = (project: any): string[] => {
  const recipientIds = [project?.created_by, ...getAssignedUserIds(project)]
    .map((userId) => String(userId || "").trim())
    .filter(Boolean);

  return [...new Set(recipientIds)];
};

export const notifyInvoiceProjectUsers = async ({
  project,
  sendNotificationsUsecase,
  title,
  body,
  data,
  excludeUserId,
}: {
  project: any;
  sendNotificationsUsecase: any;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  excludeUserId?: string;
}) => {
  const userIds = getInvoiceNotificationRecipients(project);

  if (!userIds.length) {
    return [];
  }

  return sendNotificationsUsecase({
    userIds,
    title,
    body,
    data,
    excludeUserId,
  });
};
