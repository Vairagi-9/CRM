import cron from 'node-cron';
import { userModel } from '../models';
import { logger } from '../utils/logger';

// runs every Sunday at 2:00 AM
const SESSION_CLEANUP_CRON = '0 2 * * 0';

export const startSessionCleanupScheduler = () => {
  cron.schedule(SESSION_CLEANUP_CRON, async () => {
    try {
      const count = await userModel.removeAllExpiredSessions();
      logger.info('Session cleanup completed', { usersUpdated: count });
    } catch (error: any) {
      logger.error('Session cleanup cron failed', { error: error?.message });
    }
  });

  logger.info('Session cleanup scheduler started', { cron: SESSION_CLEANUP_CRON });
};
