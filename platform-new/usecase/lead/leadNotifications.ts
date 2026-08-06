import { sendManagerNotification } from '../notification';

const LEAD_ACCESSIBILITY_KEYWORDS = new Set(["all", "me", "selected"]);

const normalizeStringArray = (value: unknown) =>
  Array.isArray(value)
    ? value
        .map((item) => String(item || "").trim())
        .filter(Boolean)
    : [];

export const getLeadSelectedUserIds = (accessibility: unknown) =>
  normalizeStringArray(accessibility).filter((value) => !LEAD_ACCESSIBILITY_KEYWORDS.has(value));

export const getLeadAssignedUserIds = (assignedUsers: unknown) => normalizeStringArray(assignedUsers);

const getActorName = async (actorUserId: string | undefined, userModel: any) => {
  if (!actorUserId || !userModel) {
    return 'A team member';
  }

  const actor = await userModel.findForAuth(actorUserId).catch(() => null);
  return actor?.full_name?.trim() || actor?.email || 'A team member';
};

const getLeadNotificationData = (lead: any, type: string, contactName: string) => ({
  type,
  leadId: lead?.id,
  contactId: lead?.contact_id ?? null,
  contactType: lead?.contact_type ?? null,
  contactName,
  importFileId: lead?.import_file_id ?? null,
});

export const resolveLeadAccessibilityNotificationUserIds = async ({
  accessibility,
  userModel,
}: {
  accessibility: unknown;
  userModel: any;
}) => {
  const accessibilityValues = normalizeStringArray(accessibility);
  const recipients = new Set<string>();

  if (accessibilityValues.includes("all")) {
    const activeUserIds = await userModel.listActiveUserIds();
    activeUserIds.forEach((userId: string) => recipients.add(userId));
  }

  if (accessibilityValues.includes("selected")) {
    getLeadSelectedUserIds(accessibilityValues).forEach((userId) => recipients.add(userId));
  }

  return [...recipients];
};

export const resolveLeadNotificationUserIds = async ({
  accessibility,
  assignedUsers,
  userModel,
}: {
  accessibility: unknown;
  assignedUsers?: unknown;
  userModel: any;
}) => {
  const recipients = new Set<string>();
  const accessibleUserIds = await resolveLeadAccessibilityNotificationUserIds({
    accessibility,
    userModel,
  });

  accessibleUserIds.forEach((userId) => recipients.add(userId));
  getLeadAssignedUserIds(assignedUsers).forEach((userId) => recipients.add(userId));

  return [...recipients];
};

export const notifyLeadCreated = async ({
  lead,
  accessibility,
  assignedUsers,
  userModel,
  sendNotificationsUsecase,
  actorUserId,
}: {
  lead: any;
  accessibility: unknown;
  assignedUsers?: unknown;
  userModel: any;
  sendNotificationsUsecase: any;
  actorUserId?: string;
}) => {
  const userIds = await resolveLeadNotificationUserIds({
    accessibility,
    assignedUsers,
    userModel,
  });

  const contactName = String(lead?.contact_name || "A contact").trim();
  const actorName = await getActorName(actorUserId, userModel);

  if (userIds.length) {
    await sendNotificationsUsecase({
      userIds,
      title: "New Lead Added",
      body: `${actorName} added ${contactName} as a lead.`,
      data: getLeadNotificationData(lead, "lead_created", contactName),
      excludeUserId: actorUserId,
    });
  }

  // Notify the actor's manager
  if (actorUserId) {
    await sendManagerNotification({
      actorUserId,
      userModel,
      sendNotificationsUsecase,
      title: "New Lead Added (Team)",
      body: `${contactName} has been added as a lead by {actorName}.`,
      data: getLeadNotificationData(lead, "lead_created", contactName),
      existingRecipientIds: userIds,
    });
  }

  return userIds;
};

export const notifyLeadAssignment = async ({
  lead,
  assignedUserIds,
  userModel,
  sendNotificationsUsecase,
  actorUserId,
}: {
  lead: any;
  assignedUserIds: string[];
  userModel?: any;
  sendNotificationsUsecase: any;
  actorUserId?: string;
}) => {
  const userIds = getLeadAssignedUserIds(assignedUserIds);
  if (!userIds.length) return [];

  const contactName = String(lead?.contact_name || "A lead").trim();

  await sendNotificationsUsecase({
    userIds,
    title: "Lead Assigned",
    body: `${contactName} has been assigned to you.`,
    data: getLeadNotificationData(lead, "lead_assigned", contactName),
    excludeUserId: actorUserId,
  });

  // Notify the actor's manager
  if (actorUserId && userModel) {
    await sendManagerNotification({
      actorUserId,
      userModel,
      sendNotificationsUsecase,
      title: "Lead Assigned (Team)",
      body: `{actorName} assigned ${contactName} to a team member.`,
      data: getLeadNotificationData(lead, "lead_assigned", contactName),
      existingRecipientIds: userIds,
    });
  }

  return userIds;
};

export const notifyLeadAccessGranted = async ({
  lead,
  accessibleUserIds,
  userModel,
  sendNotificationsUsecase,
  actorUserId,
}: {
  lead: any;
  accessibleUserIds: string[];
  userModel?: any;
  sendNotificationsUsecase: any;
  actorUserId?: string;
}) => {
  const userIds = getLeadAssignedUserIds(accessibleUserIds);
  if (!userIds.length) return [];

  const contactName = String(lead?.contact_name || "A lead").trim();
  const actorName = await getActorName(actorUserId, userModel);

  await sendNotificationsUsecase({
    userIds,
    title: "Lead Access Granted",
    body: `${actorName} shared ${contactName} with you.`,
    data: getLeadNotificationData(lead, "lead_access_granted", contactName),
    excludeUserId: actorUserId,
  });

  if (actorUserId && userModel) {
    await sendManagerNotification({
      actorUserId,
      userModel,
      sendNotificationsUsecase,
      title: "Lead Access Granted (Team)",
      body: `{actorName} shared ${contactName} with team members.`,
      data: getLeadNotificationData(lead, "lead_access_granted", contactName),
      existingRecipientIds: userIds,
    });
  }

  return userIds;
};

export const notifyFollowUpStatusChanged = async ({
  contactName,
  contactId,
  contactType,
  status,
  followUpId,
  recipientUserIds,
  sendNotificationsUsecase,
  actorUserId,
  userModel,
  extraData,
}: {
  contactName: string;
  contactId: string;
  contactType: string;
  status: string;
  followUpId: string;
  recipientUserIds: string[];
  sendNotificationsUsecase: any;
  actorUserId?: string;
  userModel?: any;
  extraData?: Record<string, unknown>;
}) => {
  if (!recipientUserIds.length) return [];

  const formattedStatus = status.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const actorName = await getActorName(actorUserId, userModel);

  return sendNotificationsUsecase({
    userIds: recipientUserIds,
    title: "Follow Up Status Updated",
    body: `${actorName} updated ${contactName}'s follow up status to "${formattedStatus}".`,
    data: {
      type: "follow_up_status_changed",
      followUpId,
      contactId,
      contactType,
      contactName,
      status,
      ...(contactType === "lead" ? { leadId: contactId } : {}),
      ...(extraData ?? {}),
    },
    excludeUserId: actorUserId,
  });
};
