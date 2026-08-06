import cron from "node-cron";
import { Database } from "../config/db";
import { sendEmail, emailTemplates } from "../config/email";
import { userModel } from "../models";
import { logger } from "../utils/logger";

const DIGEST_TIME_ZONE = process.env.DAILY_DIGEST_TIMEZONE?.trim() || "Asia/Kolkata";
const DIGEST_START_HOUR = Number(process.env.DAILY_DIGEST_START_HOUR || 7);
const DIGEST_END_HOUR = Number(process.env.DAILY_DIGEST_END_HOUR || 9);
const DIGEST_INTERVAL_MINUTES = Number(process.env.DAILY_DIGEST_INTERVAL_MINUTES || 15);
const DIGEST_GAP_MS = Number(process.env.DAILY_DIGEST_GAP_MS || 2000);
const DIGEST_STAGE_NEAR_DAYS = Number(process.env.DAILY_DIGEST_STAGE_NEAR_DAYS || 3);
const INCLUDE_CLIENTS = process.env.DAILY_DIGEST_INCLUDE_CLIENTS === "true";
const LOCK_KEY_ONE = 2147483200;
const LOCK_KEY_TWO = 2147483201;
const SAFE_DIGEST_END_HOUR = Math.max(DIGEST_START_HOUR, DIGEST_END_HOUR);
const SAFE_DIGEST_INTERVAL_MINUTES = Math.min(
  59,
  Math.max(1, DIGEST_INTERVAL_MINUTES),
);
const DIGEST_CRON_EXPRESSION = `*/${SAFE_DIGEST_INTERVAL_MINUTES} ${DIGEST_START_HOUR}-${SAFE_DIGEST_END_HOUR} * * 1-6`;

type PendingUser = {
  id: string;
  email: string;
  firstName?: string;
  fullName?: string;
  totalAssignedProjects: number;
  nearStageProjects: Array<Record<string, any>>;
  totalAssignedTasks: number;
  pendingTasks: number;
  dueTodayTasks: Array<Record<string, any>>;
  overdueTasks: Array<Record<string, any>>;
  dueTodayFollowUps: Array<Record<string, any>>;
  totalAssignedLeads: number;
  newLeads: number;
  followUpLeads: number;
  opportunityLeads: number;
  assignedLeads: Array<Record<string, any>>;
  isAfterSalesSupport: boolean;
  dispatchSummary: Record<string, any>;
  dispatchItems: Array<Record<string, any>>;
  testingSummary: Record<string, any>;
  testingDevices: Array<Record<string, any>>;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const getDateParts = (date: Date, timeZone: string) => {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";

  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    weekday: get("weekday"),
  };
};

const getLocalDateKey = (date: Date, timeZone: string) => {
  const parts = getDateParts(date, timeZone);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
};

const formatDisplayDate = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone,
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);

const canRunNow = (date: Date, timeZone: string) => {
  const parts = getDateParts(date, timeZone);
  return (
    parts.weekday !== "Sun" &&
    parts.hour >= DIGEST_START_HOUR &&
    parts.hour <= SAFE_DIGEST_END_HOUR
  );
};

const acquireLock = async () => {
  const result = await Database.query(
    "SELECT pg_try_advisory_lock($1, $2) AS locked",
    [LOCK_KEY_ONE, LOCK_KEY_TWO],
  );
  return result.rows[0]?.locked === true;
};

const releaseLock = async () => {
  await Database.query("SELECT pg_advisory_unlock($1, $2)", [
    LOCK_KEY_ONE,
    LOCK_KEY_TWO,
  ]);
};

const getRecipientName = (user: PendingUser) =>
  String(user.firstName || user.fullName || "Team Member").trim() || "Team Member";

const hasDigestContent = (user: PendingUser) =>
  user.totalAssignedProjects > 0 ||
  user.totalAssignedTasks > 0 ||
  user.pendingTasks > 0 ||
  user.totalAssignedLeads > 0 ||
  user.nearStageProjects.length > 0 ||
  user.dueTodayTasks.length > 0 ||
  user.overdueTasks.length > 0 ||
  user.dueTodayFollowUps.length > 0 ||
  user.assignedLeads.length > 0 ||
  user.dispatchItems.length > 0 ||
  user.testingDevices.length > 0 ||
  Number(user.dispatchSummary?.pending_dispatch_count ?? 0) > 0 ||
  Number(user.dispatchSummary?.expected_today_count ?? 0) > 0 ||
  Number(user.dispatchSummary?.overdue_dispatch_count ?? 0) > 0 ||
  Number(user.testingSummary?.testing_in_progress_count ?? 0) > 0 ||
  Number(user.testingSummary?.updated_today_count ?? 0) > 0;

const sendDailyDigestToUser = async (user: PendingUser, localDate: string) => {
  if (!hasDigestContent(user)) {
    logger.debug("Daily digest skipped because there is no content to send", {
      userId: user.id,
      email: user.email,
      localDate,
    });
    return false;
  }

  const template = emailTemplates.dailyUserDigest({
    recipientName: getRecipientName(user),
    summaryDateLabel: formatDisplayDate(new Date(), DIGEST_TIME_ZONE),
    dashboardUrl: process.env.FRONTEND_URL,
    timeZone: DIGEST_TIME_ZONE,
    stats: {
      totalAssignedProjects: user.totalAssignedProjects,
      totalAssignedTasks: user.totalAssignedTasks,
      pendingTasks: user.pendingTasks,
      totalAssignedLeads: user.totalAssignedLeads,
      newLeads: user.newLeads,
      followUpLeads: user.followUpLeads,
      opportunityLeads: user.opportunityLeads,
    },
    nearStageProjects: user.nearStageProjects,
    dueTodayTasks: user.dueTodayTasks,
    overdueTasks: user.overdueTasks,
    dueTodayFollowUps: user.dueTodayFollowUps,
    assignedLeads: user.assignedLeads,
    isAfterSalesSupport: user.isAfterSalesSupport,
    dispatchSummary: user.dispatchSummary,
    dispatchItems: user.dispatchItems,
    testingSummary: user.testingSummary,
    testingDevices: user.testingDevices,
  });

  await sendEmail({
    to: user.email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });

  await userModel.markDailyDigestSent({
    userId: user.id,
    localDate,
  });

  return true;
};

export const startDailyUserDigestScheduler = () => {
  let isRunning = false;

  const runDigestJob = async (trigger: "startup" | "cron") => {
    if (isRunning) {
      logger.debug("Daily digest job skipped because another run is active", {
        trigger,
      });
      return;
    }

    if (!canRunNow(new Date(), DIGEST_TIME_ZONE)) {
      return;
    }

    isRunning = true;

    try {
      const locked = await acquireLock();
      if (!locked) {
        return;
      }

      try {
        const localDate = getLocalDateKey(new Date(), DIGEST_TIME_ZONE);
        const users = (await userModel.getUsersPendingDailyDigest({
          localDate,
          includeClients: INCLUDE_CLIENTS,
          stageNearDays: DIGEST_STAGE_NEAR_DAYS,
          timeZone: DIGEST_TIME_ZONE,
        })) as PendingUser[];

        for (let index = 0; index < users.length; index++) {
          const user = users[index];

          try {
            const sent = await sendDailyDigestToUser(user, localDate);
            logger.info(sent ? "Daily digest email sent" : "Daily digest email skipped", {
              userId: user.id,
              email: user.email,
              localDate,
              trigger,
            });
          } catch (error: any) {
            logger.error("Failed to send daily digest email", {
              userId: user.id,
              email: user.email,
              localDate,
              trigger,
              error: error?.message,
            });
          }

          if (index < users.length - 1) {
            await sleep(DIGEST_GAP_MS);
          }
        }
      } finally {
        await releaseLock();
      }
    } catch (error: any) {
      logger.error("Daily digest cron job failed", {
        trigger,
        error: error?.message,
      });
    } finally {
      isRunning = false;
    }
  };

  cron.schedule(
    DIGEST_CRON_EXPRESSION,
    () => {
      void runDigestJob("cron");
    },
    {
      timezone: DIGEST_TIME_ZONE,
    },
  );

  void runDigestJob("startup");

  logger.info("Daily digest cron scheduler started", {
    timezone: DIGEST_TIME_ZONE,
    startHour: DIGEST_START_HOUR,
    endHour: SAFE_DIGEST_END_HOUR,
    intervalMinutes: SAFE_DIGEST_INTERVAL_MINUTES,
    gapMs: DIGEST_GAP_MS,
    cron: DIGEST_CRON_EXPRESSION,
  });
};
