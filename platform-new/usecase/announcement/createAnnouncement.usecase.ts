import {
  AnnouncementAudienceMatchType,
  AnnouncementPriority,
  AnnouncementVisibilityType,
  UserRole,
} from '../../enums';

const ALLOWED_ROLES = new Set<string>([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER]);
const ALLOWED_PRIORITIES = new Set<string>([
  AnnouncementPriority.LOW,
  AnnouncementPriority.NORMAL,
  AnnouncementPriority.HIGH,
]);
const ALLOWED_VISIBILITY_TYPES = new Set<string>([
  AnnouncementVisibilityType.ALL,
  AnnouncementVisibilityType.TARGETED,
]);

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

const createAnnouncementUsecase = ({
  announcementModel,
  userModel,
  sendNotificationsUsecase,
  ValidationError,
  logger,
}: any) => {
  const userHasAnnouncementReadAccess = (user: any) =>
    user?.isActive
    && Array.isArray(user?.permissions)
    && (
      user.permissions.includes('*')
      || user.permissions.includes('announcement:read')
      || user.permissions.includes('announcement:manage')
    );

  const matchesAudience = (user: any, audience: any) => {
    const roles = normalizeStringArray(audience?.roles, (item) => item.toLowerCase());
    const departments = normalizeStringArray(audience?.departments, (item) => item.toLowerCase());
    const userIds = normalizeStringArray(audience?.user_ids);
    const checks: boolean[] = [];

    if (roles.length) {
      checks.push(roles.includes(String(user?.roleName || '').trim().toLowerCase()));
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

  return async (payload: any, actor: { id: string; role?: string }) => {
    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    const content = typeof payload.content === 'string' ? payload.content.trim() : '';
    const visibilityType = String(payload.visibility_type || AnnouncementVisibilityType.ALL).trim().toLowerCase();
    const priority = String(payload.priority || AnnouncementPriority.NORMAL).trim().toLowerCase();
    const startsAt = payload.starts_at ? new Date(payload.starts_at) : null;
    const expiresAt = payload.expires_at ? new Date(payload.expires_at) : null;
    const files = normalizeStringArray(payload.files);
    const audience = {
      match_type: String(payload?.audience?.match_type || AnnouncementAudienceMatchType.ALL).trim().toLowerCase(),
      roles: normalizeStringArray(payload?.audience?.roles, (item) => item.toLowerCase()),
      departments: normalizeStringArray(payload?.audience?.departments, (item) => item.toLowerCase()),
      user_ids: normalizeStringArray(payload?.audience?.user_ids),
    };

    if (!title) {
      throw new ValidationError('title is required');
    }

    if (!content) {
      throw new ValidationError('content is required');
    }

    if (!ALLOWED_VISIBILITY_TYPES.has(visibilityType)) {
      throw new ValidationError('visibility_type must be either all or targeted');
    }

    if (!ALLOWED_PRIORITIES.has(priority)) {
      throw new ValidationError('priority must be low, normal, or high');
    }

    if (audience.match_type !== AnnouncementAudienceMatchType.ALL) {
      throw new ValidationError('audience.match_type must be all');
    }

    if (audience.roles.some((role) => !ALLOWED_ROLES.has(role))) {
      throw new ValidationError('audience.roles contains an invalid role');
    }

    if (
      visibilityType === AnnouncementVisibilityType.TARGETED
      && !audience.roles.length
      && !audience.departments.length
      && !audience.user_ids.length
    ) {
      throw new ValidationError('Targeted announcements must include at least one audience filter');
    }

    if (startsAt && Number.isNaN(startsAt.getTime())) {
      throw new ValidationError('starts_at must be a valid date');
    }

    if (expiresAt && Number.isNaN(expiresAt.getTime())) {
      throw new ValidationError('expires_at must be a valid date');
    }

    if (startsAt && expiresAt && expiresAt < startsAt) {
      throw new ValidationError('expires_at cannot be earlier than starts_at');
    }

    const announcement = await announcementModel.create({
      title,
      content,
      visibility_type: visibilityType,
      audience: visibilityType === AnnouncementVisibilityType.ALL ? {} : audience,
      files,
      priority,
      starts_at: startsAt,
      expires_at: expiresAt,
      is_active: true,
      created_by: actor.id,
      updated_by: actor.id,
    });

    logger.info('Announcement created successfully', {
      announcementId: announcement?.id,
      createdBy: actor.id,
      visibilityType,
      audience,
    });

    const recipientUserIds: string[] = [];
    const seenUserIds = new Set<string>();
    const userPageSize = 1000;
    let userPage = 1;
    let totalUsers = 0;

    do {
      const { users, total } = await userModel.getAllUsers(
        { isActive: true },
        userPage,
        userPageSize,
      );
      totalUsers = total;

      users
        .filter(userHasAnnouncementReadAccess)
        .filter((user: any) => (
          visibilityType === AnnouncementVisibilityType.ALL
            ? true
            : matchesAudience(user, audience)
        ))
        .forEach((user: any) => {
          if (!user?.id || seenUserIds.has(user.id)) {
            return;
          }

          seenUserIds.add(user.id);
          recipientUserIds.push(user.id);
        });

      userPage++;
    } while ((userPage - 1) * userPageSize < totalUsers);

    await sendNotificationsUsecase({
      userIds: recipientUserIds,
      title: `New Announcement: ${title}`,
      body: content.length > 140 ? `${content.slice(0, 137)}...` : content,
      data: {
        type: 'announcement_created',
        announcementId: announcement?.id,
      },
      excludeUserId: actor.id,
    });

    return announcement;
  };
};

export default createAnnouncementUsecase;
