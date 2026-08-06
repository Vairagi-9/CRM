import { Router } from 'express';
import { authenticate, isAuthorizedAny, validate } from '../middleware';
import { createAnnouncement, getAnnouncementById, listAnnouncements, updateAnnouncement } from '../controller/announcement';
import { announcementFiltersEntity, announcementIdEntity, createAnnouncementEntity, updateAnnouncementEntity } from '../entities/announcement';

const router = Router();

router.use(authenticate);

router.get(
  '/announcements',
  isAuthorizedAny(['announcement:read', 'announcement:manage']),
  validate(announcementFiltersEntity),
  listAnnouncements,
);

router.get(
  '/announcements/:announcementId',
  isAuthorizedAny(['announcement:read', 'announcement:manage']),
  validate(announcementIdEntity),
  getAnnouncementById,
);

router.post(
  '/announcements',
  isAuthorizedAny(['announcement:create', 'announcement:manage']),
  validate(createAnnouncementEntity),
  createAnnouncement,
);

router.patch(
  '/announcements/:announcementId',
  isAuthorizedAny(['announcement:update:own', 'announcement:manage']),
  validate([...announcementIdEntity, ...updateAnnouncementEntity]),
  updateAnnouncement,
);

export default router;
