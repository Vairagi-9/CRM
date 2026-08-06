import { AnnouncementVisibilityType } from '../../enums';

const normalizeStringArray = (value: unknown, normalizer?: (item: string) => string) => {
  if (!Array.isArray(value)) return [];

  return Array.from(
    new Set(
      value
        .map((item) => String(item ?? '').trim())
        .filter(Boolean)
        .map((item) => (normalizer ? normalizer(item) : item)),
    ),
  );
};

const matchesAudience = (user: any, audience: any) => {
  const roles = normalizeStringArray(audience?.roles, (item) => item.toLowerCase());
  const departments = normalizeStringArray(audience?.departments, (item) => item.toLowerCase());
  const userIds = normalizeStringArray(audience?.user_ids);

  const checks: boolean[] = [];

  if (roles.length) {
    checks.push(roles.includes(String(user?.roleName || user?.role || '').trim().toLowerCase()));
  }

  if (departments.length) {
    checks.push(departments.includes(String(user?.department || '').trim().toLowerCase()));
  }

  if (userIds.length) {
    checks.push(userIds.includes(String(user?.id || '').trim()));
  }

  if (!checks.length) {
    return false;
  }

  return checks.every(Boolean);
};

const getAnnouncementByIdUsecase = ({
  announcementModel,
  userModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (
    announcementId: string,
    actor: { id: string; role?: string; permissions?: string[] },
  ) => {
    const userId = actor?.id;
    const permissions = actor?.permissions || [];

    if (!userId) {
      throw new AuthorizationError('Authentication required');
    }

    if (!announcementId || typeof announcementId !== 'string') {
      throw new ValidationError('announcementId is required');
    }

    const canReadAnnouncements =
      permissions.includes('*')
      || permissions.includes('announcement:manage')
      || permissions.includes('announcement:read');

    if (!canReadAnnouncements) {
      throw new AuthorizationError('You do not have permission to view announcements');
    }

    const viewer = await userModel.getUserById(userId);
    if (!viewer || !viewer.isActive) {
      throw new AuthorizationError('Active user account required');
    }

    const announcement = await announcementModel.findById(announcementId);

    if (!announcement || !announcement.is_active) {
      throw new NotFoundError('Announcement');
    }

    const now = new Date();
    const hasStarted = !announcement.starts_at || new Date(announcement.starts_at) <= now;
    const notExpired = !announcement.expires_at || new Date(announcement.expires_at) >= now;

    if (!hasStarted || !notExpired) {
      throw new NotFoundError('Announcement');
    }

    const canAccessAnnouncement = announcement.visibility_type === AnnouncementVisibilityType.ALL
      ? true
      : matchesAudience(viewer, announcement.audience);

    if (!canAccessAnnouncement) {
      throw new NotFoundError('Announcement');
    }

    logger.info('Announcement fetched successfully', {
      announcementId,
      userId,
    });

    return announcement;
  };
};

export default getAnnouncementByIdUsecase;
