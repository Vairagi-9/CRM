type AuthUser = {
  id: string;
  role?: string | null;
  is_active?: boolean;
  permissions?: string[];
};

type TicketLike = {
  id: string;
  created_by?: string | null;
  assigned_to?: string | null;
};

const hasAny = (permissions: string[], required: string[]) =>
  required.some((perm) => permissions.includes(perm));

export const canUserReadTicket = (user: AuthUser | null, ticket: TicketLike): boolean => {
  if (!user || !user.id) return false;
  if (user.is_active === false) return false;

  const isCreator = String(ticket.created_by || '') === String(user.id);
  const isAssignee = String(ticket.assigned_to || '') === String(user.id);

  // Always allow notifications for the ticket creator or assignee.
  if (isCreator || isAssignee) return true;

  const role = String(user.role || '');
  const permissions = Array.isArray(user.permissions) ? user.permissions : [];

  const canReadAll =
    role === 'super_admin' ||
    role === 'admin' ||
    permissions.includes('*') ||
    hasAny(permissions, ['ticket:manage', 'ticket:read:all']);

  if (canReadAll) return true;

  const canReadScoped = hasAny(permissions, ['ticket:read:assigned', 'ticket:read:own']);
  if (!canReadScoped) return false;

  return false;
};

export const filterTicketNotificationRecipients = async (
  userIds: string[],
  ticket: TicketLike,
  userModel: { findForAuth: (id: string) => Promise<AuthUser | null> },
): Promise<string[]> => {
  const uniqueIds = [...new Set((userIds || []).map((id) => String(id || '').trim()).filter(Boolean))];
  if (!uniqueIds.length) return [];

  const users = await Promise.all(uniqueIds.map((id) => userModel.findForAuth(id)));

  return uniqueIds.filter((id, index) => canUserReadTicket(users[index], ticket));
};

