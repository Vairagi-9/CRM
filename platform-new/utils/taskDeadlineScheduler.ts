import { logger } from './logger';
import { sendTaskDeadlineNotificationsUsecase } from '../usecase/task';

const DEFAULT_INTERVAL_MS = 60 * 60 * 1000;

const parseEnabled = (value?: string) => {
  if (!value) return true;
  return value !== 'false' && value !== '0';
};

const parseIntervalMs = (value?: string) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_INTERVAL_MS;
  }
  return parsed;
};

export const startTaskDeadlineScheduler = () => {
  const enabled = parseEnabled(process.env.TASK_DEADLINE_NOTIFICATIONS_ENABLED);
  if (!enabled) {
    logger.info('Task deadline notification scheduler is disabled');
    return null;
  }

  const intervalMs = parseIntervalMs(process.env.TASK_DEADLINE_NOTIFICATIONS_INTERVAL_MS);
  let isRunning = false;

  const run = async () => {
    if (isRunning) {
      logger.warn('Skipping task deadline notification run because the previous cycle is still active');
      return;
    }

    isRunning = true;

    try {
      const result = await sendTaskDeadlineNotificationsUsecase();
      logger.info('Task deadline notification scheduler cycle completed', result);
    } catch (error: any) {
      logger.error('Task deadline notification scheduler cycle failed', {
        error: error?.message,
        stack: error?.stack,
      });
    } finally {
      isRunning = false;
    }
  };

  logger.info('Task deadline notification scheduler started', { intervalMs });

  void run();
  return setInterval(() => {
    void run();
  }, intervalMs);
};
