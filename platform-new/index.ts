import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import { Database } from "./config/db";
import { logger } from "./utils";
import { startDailyUserDigestScheduler } from "./services/dailyUserDigestScheduler";
import { startWeeklySalesTargetSummaryScheduler } from "./services/weeklySalesTargetSummaryScheduler";
import { startTaskDeadlineScheduler } from "./utils/taskDeadlineScheduler";
import { startFollowUpReminderScheduler } from "./utils/followUpReminderScheduler";
import { startSessionCleanupScheduler } from "./services/sessionCleanupScheduler";
import { startNotificationCleanupScheduler } from "./utils/notificationCleanupScheduler";

const PORT = process.env.PORT || 5000;

async function startServer(): Promise<void> {
  try {
    // Initialize database connection pool
    await Database.init();
    startDailyUserDigestScheduler();
    startWeeklySalesTargetSummaryScheduler();
    startTaskDeadlineScheduler();
    startFollowUpReminderScheduler();
    startSessionCleanupScheduler();
    startNotificationCleanupScheduler();

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
