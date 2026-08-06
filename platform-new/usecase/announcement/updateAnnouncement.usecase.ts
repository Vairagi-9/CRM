import {
  AnnouncementAudienceMatchType,
  AnnouncementPriority,
  AnnouncementVisibilityType,
  UserRole,
} from '../../enums';

const ALLOWED_UPDATE_FIELDS = new Set([
  'title',
  'content',
  'visibility_type',
  'audience',
  'files',
  'priority',
  'starts_at',
  'expires_at',
]);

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

const updateAnnouncementUsecase = ({
  announcementModel,
  documentModel,
  userModel,
  sendNotificationsUsecase,
  AuthorizationError,
  NotFoundError,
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

  const buildUpdateSummary = (changedFields: string[], announcement: any) => {
    const labels = changedFields.map((field) => {
      switch (field) {
        case 'title':
          return 'title';
        case 'content':
          return 'content';
        case 'visibility_type':
        case 'audience':
          return 'audience';
        case 'files':
          return 'attachments';
        case 'priority':
          return `priority (${announcement.priority})`;
        case 'starts_at':
          return 'start date';
        case 'expires_at':
          return 'expiry date';
        default:
          return field.replace(/_/g, ' ');
      }
    });

    return labels.join(', ');
  };

  const normalizeFiles = async (files: unknown, actorId: string) => {
    const normalizedFiles = normalizeStringArray(files);

    if (!normalizedFiles.length) {
      return [];
    }

    const documents = await documentModel.findByPaths(normalizedFiles);

    if (documents.length !== normalizedFiles.length) {
      throw new ValidationError('One or more announcement files were not found');
    }

    const documentByPath = new Map<string, any>(
      documents.map((document: any) => [document.file_path as string, document]),
    );

    for (const filePath of normalizedFiles) {
      const document: any = documentByPath.get(filePath);

      if (!document || document.is_deleted) {
        throw new ValidationError('One or more announcement files were not found');
      }

      if (!String(document.file_path || '').startsWith('documents/announcements/')) {
        throw new ValidationError('Announcement files must be uploaded using the announcement document flow');
      }

      if (document.uploaded_by !== actorId) {
        throw new ValidationError('You can only attach files uploaded by you');
      }
    }

    return normalizedFiles;
  };

  return async (
    announcementId: string,
    data: any,
    actor: { id: string; permissions?: string[] },
  ) => {
    const userId = actor?.id;
    const permissions = actor?.permissions || [];

    logger.info('Updating announcement', {
      announcementId,
      userId,
      updateFields: Object.keys(data || {}),
    });

    if (!userId) {
      throw new AuthorizationError('Authentication required');
    }

    const payloadKeys = Object.keys(data || {});
    if (!payloadKeys.length) {
      throw new ValidationError('No fields provided for update');
    }

    const disallowedKeys = payloadKeys.filter((key) => !ALLOWED_UPDATE_FIELDS.has(key));
    if (disallowedKeys.length) {
      throw new ValidationError(`Invalid update fields: ${disallowedKeys.join(', ')}`);
    }

    const existing = await announcementModel.findById(announcementId);
    if (!existing) {
      throw new NotFoundError('Announcement');
    }

    const canManage =
      permissions.includes('*') ||
      permissions.includes('announcement:manage');

    const canUpdateOwn =
      permissions.includes('announcement:update:own') &&
      existing.created_by === userId;

    if (!canManage && !canUpdateOwn) {
      throw new AuthorizationError('You do not have permission to update this announcement');
    }

    const normalizedData: Record<string, any> = {};

    if (Object.prototype.hasOwnProperty.call(data, 'title')) {
      normalizedData.title = typeof data.title === 'string' ? data.title.trim() : '';
      if (!normalizedData.title) {
        throw new ValidationError('title is required');
      }
    }

    if (Object.prototype.hasOwnProperty.call(data, 'content')) {
      normalizedData.content = typeof data.content === 'string' ? data.content.trim() : '';
      if (!normalizedData.content) {
        throw new ValidationError('content is required');
      }
    }

    const nextVisibilityType = Object.prototype.hasOwnProperty.call(data, 'visibility_type')
      ? String(data.visibility_type || '').trim().toLowerCase()
      : existing.visibility_type;

    if (Object.prototype.hasOwnProperty.call(data, 'visibility_type')) {
      if (!ALLOWED_VISIBILITY_TYPES.has(nextVisibilityType)) {
        throw new ValidationError('visibility_type must be either all or targeted');
      }
      normalizedData.visibility_type = nextVisibilityType;
    }

    if (Object.prototype.hasOwnProperty.call(data, 'priority')) {
      const priority = String(data.priority || '').trim().toLowerCase();
      if (!ALLOWED_PRIORITIES.has(priority)) {
        throw new ValidationError('priority must be low, normal, or high');
      }
      normalizedData.priority = priority;
    }

    if (Object.prototype.hasOwnProperty.call(data, 'starts_at')) {
      const startsAt = data.starts_at ? new Date(data.starts_at) : null;
      if (startsAt && Number.isNaN(startsAt.getTime())) {
        throw new ValidationError('starts_at must be a valid date');
      }
      normalizedData.starts_at = startsAt;
    }

    if (Object.prototype.hasOwnProperty.call(data, 'expires_at')) {
      const expiresAt = data.expires_at ? new Date(data.expires_at) : null;
      if (expiresAt && Number.isNaN(expiresAt.getTime())) {
        throw new ValidationError('expires_at must be a valid date');
      }
      normalizedData.expires_at = expiresAt;
    }

    const effectiveStartsAt = Object.prototype.hasOwnProperty.call(normalizedData, 'starts_at')
      ? normalizedData.starts_at
      : existing.starts_at;
    const effectiveExpiresAt = Object.prototype.hasOwnProperty.call(normalizedData, 'expires_at')
      ? normalizedData.expires_at
      : existing.expires_at;

    if (effectiveStartsAt && effectiveExpiresAt && effectiveExpiresAt < effectiveStartsAt) {
      throw new ValidationError('expires_at cannot be earlier than starts_at');
    }

    const normalizedAudience = Object.prototype.hasOwnProperty.call(data, 'audience')
      ? {
          match_type: String(data?.audience?.match_type || AnnouncementAudienceMatchType.ALL).trim().toLowerCase(),
          roles: normalizeStringArray(data?.audience?.roles, (item) => item.toLowerCase()),
          departments: normalizeStringArray(data?.audience?.departments, (item) => item.toLowerCase()),
          user_ids: normalizeStringArray(data?.audience?.user_ids),
        }
      : existing.audience || {};

    if (Object.prototype.hasOwnProperty.call(data, 'audience')) {
      if (normalizedAudience.match_type !== AnnouncementAudienceMatchType.ALL) {
        throw new ValidationError('audience.match_type must be all');
      }

      if (normalizedAudience.roles.some((role: string) => !ALLOWED_ROLES.has(role))) {
        throw new ValidationError('audience.roles contains an invalid role');
      }

      normalizedData.audience = normalizedAudience;
    }

    const effectiveAudience = Object.prototype.hasOwnProperty.call(normalizedData, 'audience')
      ? normalizedData.audience
      : existing.audience || {};

    if (
      nextVisibilityType === AnnouncementVisibilityType.TARGETED
      && !normalizeStringArray(effectiveAudience.roles).length
      && !normalizeStringArray(effectiveAudience.departments).length
      && !normalizeStringArray(effectiveAudience.user_ids).length
    ) {
      throw new ValidationError('Targeted announcements must include at least one audience filter');
    }

    if (Object.prototype.hasOwnProperty.call(data, 'files')) {
      normalizedData.files = await normalizeFiles(data.files, userId);
    }

    const changes = announcementModel.detectChanges(existing, normalizedData);

    if (!changes.hasChanges) {
      logger.info('No changes detected, returning existing announcement', {
        announcementId,
        userId,
      });

      return {
        announcement: existing,
        changes,
        message: 'No changes detected. Announcement is already up to date.',
      };
    }

    const updatedAnnouncement = await announcementModel.update(announcementId, normalizedData, userId);

    if (!updatedAnnouncement) {
      throw new NotFoundError('Announcement');
    }

    logger.info('Announcement updated successfully', {
      announcementId,
      userId,
      changedFields: changes.changedFields,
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
          updatedAnnouncement.visibility_type === AnnouncementVisibilityType.ALL
            ? true
            : matchesAudience(user, updatedAnnouncement.audience)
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
      title: `Announcement Updated: ${updatedAnnouncement.title}`,
      body: `Updated fields: ${buildUpdateSummary(changes.changedFields, updatedAnnouncement)}.`,
      data: {
        type: 'announcement_updated',
        announcementId: updatedAnnouncement.id,
        changedFields: changes.changedFields,
      },
      excludeUserId: userId,
    });

    return {
      announcement: updatedAnnouncement,
      changes,
      message: `Announcement updated successfully. ${changes.changedFields.length} field(s) changed: ${changes.changedFields.join(', ')}`,
    };
  };
};

export default updateAnnouncementUsecase;
