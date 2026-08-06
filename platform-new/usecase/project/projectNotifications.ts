const getAssignedUserIds = (project: any): string[] =>
  Array.isArray(project?.assigned_to)
    ? project.assigned_to
        .map((assignedUser: any) => assignedUser?.id)
        .filter(Boolean)
    : [];

const getProjectNotificationRecipients = (project: any): string[] => {
  const candidateUserIds = [project?.created_by, ...getAssignedUserIds(project)]
    .map((userId) => String(userId || "").trim())
    .filter(Boolean);

  return [...new Set(candidateUserIds)];
};

export const notifyProjectUsers = async ({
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
  const userIds = getProjectNotificationRecipients(project);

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
