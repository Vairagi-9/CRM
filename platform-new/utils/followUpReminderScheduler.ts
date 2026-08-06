import { logger } from "./logger";
import { sendFollowUpReminderNotificationsUsecase } from "../usecase/followUp";

const DEFAULT_INTERVAL_MS = 60 * 60 * 1000;

const parseEnabled = (value?: string) => {
  if (!value) return true;
  return value !== "false" && value !== "0";
};

const parseIntervalMs = (value?: string) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_INTERVAL_MS;
  }
  return parsed;
};

export const startFollowUpReminderScheduler = () => {
  const enabled = parseEnabled(process.env.FOLLOW_UP_REMINDER_NOTIFICATIONS_ENABLED);
  if (!enabled) {
    logger.info("Follow up reminder notification scheduler is disabled");
    return null;
  }

  const intervalMs = parseIntervalMs(process.env.FOLLOW_UP_REMINDER_NOTIFICATIONS_INTERVAL_MS);
  let isRunning = false;

  const run = async () => {
    if (isRunning) {
      logger.warn("Skipping follow up reminder notification run because the previous cycle is still active");
      return;
    }

    isRunning = true;

    try {
      const result = await sendFollowUpReminderNotificationsUsecase();
      logger.info("Follow up reminder notification scheduler cycle completed", result);
    } catch (error: any) {
      logger.error("Follow up reminder notification scheduler cycle failed", {
        error: error?.message,
        stack: error?.stack,
      });
    } finally {
      isRunning = false;
    }
  };

  logger.info("Follow up reminder notification scheduler started", { intervalMs });

  void run();
  return setInterval(() => {
    void run();
  }, intervalMs);
};
