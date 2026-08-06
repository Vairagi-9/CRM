import { AnnouncementPriority } from '../../enums';

const ALLOWED_PRIORITIES = new Set<string>([
  AnnouncementPriority.LOW,
  AnnouncementPriority.NORMAL,
  AnnouncementPriority.HIGH,
]);

const listAnnouncementsUsecase = ({
  announcementModel,
  userModel,
  getPaginationMeta,
  AuthorizationError,
  ValidationError,
  logger,
}: any) => {
  return async (
    filters: any,
    actor: { id: string; role?: string; permissions?: string[] },
  ) => {
    const userId = actor?.id;
    const permissions = actor?.permissions || [];

    if (!userId) {
      throw new AuthorizationError('Authentication required');
    }

    const canReadAnnouncements =
      permissions.includes('*')
      || permissions.includes('announcement:manage')
      || permissions.includes('announcement:read');

    if (!canReadAnnouncements) {
      throw new AuthorizationError('You do not have permission to view announcements');
    }

    const priority = filters.priority == null ? null : String(filters.priority).trim().toLowerCase();
    if (priority && !ALLOWED_PRIORITIES.has(priority)) {
      throw new ValidationError('priority must be low, normal, or high');
    }

    const viewer = await userModel.getUserById(userId);
    if (!viewer || !viewer.isActive) {
      throw new AuthorizationError('Active user account required');
    }

    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));

    const { announcements, total } = await announcementModel.findVisibleForUser({
      search: typeof filters.search === 'string' ? filters.search.trim() : '',
      priority,
      page,
      limit,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
    }, viewer);

    const pagination = getPaginationMeta(total, {
      page,
      limit,
      sortBy: filters.sortBy ?? 'created_at',
      sortOrder: filters.sortOrder ?? 'desc',
    });

    logger.info('Announcements fetched successfully', {
      userId,
      visibleCount: total,
      returnedCount: announcements.length,
    });

    return {
      announcements,
      pagination,
    };
  };
};

export default listAnnouncementsUsecase;
