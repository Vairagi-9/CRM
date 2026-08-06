import cron from 'node-cron';
import { logger } from './logger';
import { notificationModel } from '../models';

const DEFAULT_CRON = '15 13 * * *'; // 1:15 PM daily
const DEFAULT_TIMEZONE = 'Asia/Kolkata';
const DEFAULT_RETENTION_DAYS = 30;
const parseEnabled = (value?: string) => {
  if (!value) return true;
  return value !== 'false' && value !== '0';
};

const parseRetentionDays = (value?: string) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_RETENTION_DAYS;
  }
  return Math.floor(parsed);
};

export const startNotificationCleanupScheduler = () => {
  const enabled = parseEnabled(process.env.NOTIFICATION_CLEANUP_ENABLED);
  if (!enabled) {
    logger.info('Notification cleanup scheduler is disabled');
    return null;
  }

  const cronExpr = process.env.NOTIFICATION_CLEANUP_CRON || DEFAULT_CRON;
  const timezone = process.env.NOTIFICATION_CLEANUP_TIMEZONE || DEFAULT_TIMEZONE;
  const retentionDays = parseRetentionDays(process.env.NOTIFICATION_RETENTION_DAYS);

  if (!cron.validate(cronExpr)) {
    logger.error('Invalid notification cleanup cron expression; scheduler not started', { cronExpr });
    return null;
  }

  let isRunning = false;

  const task = cron.schedule(
    cronExpr,
    async () => {
      if (isRunning) {
        logger.warn('Skipping notification cleanup run because the previous cycle is still active');
        return;
      }

      isRunning = true;
      try {
        const result = await notificationModel.deleteOlderThanDays(retentionDays);
        logger.info('Notification cleanup completed', { retentionDays, ...result });
      } catch (error: any) {
        logger.error('Notification cleanup failed', {
          error: error?.message,
          stack: error?.stack,
        });
      } finally {
        isRunning = false;
      }
    },
    { timezone }
  );

  logger.info('Notification cleanup scheduler started', { cronExpr, timezone, retentionDays });
  return task;
};
