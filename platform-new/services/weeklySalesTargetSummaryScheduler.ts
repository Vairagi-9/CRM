import cron from "node-cron";
import { Database } from "../config/db";
import { sendEmail, emailTemplates } from "../config/email";
import { reportModel } from "../models";
import { logger } from "../utils/logger";

const SUMMARY_TIME_ZONE = process.env.DAILY_DIGEST_TIMEZONE?.trim() || "Asia/Kolkata";
const SUMMARY_CRON_EXPRESSION =
  process.env.SALES_TARGET_WEEKLY_SUMMARY_CRON?.trim() || "30 17 * * 6";
const SUMMARY_DAY_OF_WEEK = Number(process.env.SALES_TARGET_WEEKLY_SUMMARY_DAY ?? 6); // 0=Sun ... 6=Sat
const SUMMARY_HOUR = Number(process.env.SALES_TARGET_WEEKLY_SUMMARY_HOUR ?? 17);
const SUMMARY_MINUTE = Number(process.env.SALES_TARGET_WEEKLY_SUMMARY_MINUTE ?? 30);
const LOCK_KEY_ONE = 2147483220;
const LOCK_KEY_TWO = 2147483221;

type SalesTargetSummaryRow = {
  assigned_to_user_id: string | null;
  assigned_by_user_id: string | null;
  assigned_to_name?: string;
  assigned_to_email?: string;
  assigned_by_name?: string;
  assigned_by_email?: string;
  report_name: string;
  report_year: string;
  period_type?: string | null;
  quarter_number?: number | null;
  month_number?: number | null;
  month_name?: string | null;
  week_number: number | null;
  start_date: string | null;
  end_date: string | null;
  target_amount: number;
  achieved_amount?: number;
  remaining_amount?: number;
  achievement_percent?: number;
  status?: string;
};

const getLocalDateKey = (date: Date, timeZone: string) => {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
};

const getDateParts = (date: Date, timeZone: string) => {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";

  const weekdayIndex =
    get("weekday") === "Sun"
      ? 0
      : get("weekday") === "Mon"
        ? 1
        : get("weekday") === "Tue"
          ? 2
          : get("weekday") === "Wed"
            ? 3
            : get("weekday") === "Thu"
              ? 4
              : get("weekday") === "Fri"
                ? 5
                : 6;

  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekdayIndex,
    hour: Number(get("hour")),
    minute: Number(get("minute")),
  };
};

const formatLocalDateKey = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

const getPreviousDateKey = (localDate: string, daysBack: number) => {
  const [year, month, day] = localDate.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  utcDate.setUTCDate(utcDate.getUTCDate() - daysBack);
  return formatLocalDateKey(
    utcDate.getUTCFullYear(),
    utcDate.getUTCMonth() + 1,
    utcDate.getUTCDate(),
  );
};

const getScheduledSummaryDate = (
  date: Date,
  timeZone: string,
  trigger: "startup" | "cron",
) => {
  const parts = getDateParts(date, timeZone);
  const todayDateKey = formatLocalDateKey(parts.year, parts.month, parts.day);

  if (trigger === "cron") {
    if (
      parts.weekdayIndex === SUMMARY_DAY_OF_WEEK &&
      parts.hour === SUMMARY_HOUR &&
      parts.minute === SUMMARY_MINUTE
    ) {
      return todayDateKey;
    }
    return null;
  }

  if (
    parts.weekdayIndex === SUMMARY_DAY_OF_WEEK &&
    (parts.hour > SUMMARY_HOUR ||
      (parts.hour === SUMMARY_HOUR && parts.minute >= SUMMARY_MINUTE))
  ) {
    return todayDateKey;
  }

  const daysSinceScheduled =
    (parts.weekdayIndex - SUMMARY_DAY_OF_WEEK + 7) % 7 || 7;
  return getPreviousDateKey(todayDateKey, daysSinceScheduled);
};

const formatDisplayDate = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone,
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);

const formatDisplayDateFromKey = (localDate: string, timeZone: string) => {
  const [year, month, day] = localDate.split("-").map(Number);
  return formatDisplayDate(new Date(Date.UTC(year, month - 1, day, 12, 0, 0)), timeZone);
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

const groupBy = <T extends Record<string, any>>(rows: T[], key: keyof T) => {
  const map = new Map<string, T[]>();
  rows.forEach((row) => {
    const id = row[key] ? String(row[key]) : "";
    if (!id) return;
    if (!map.has(id)) map.set(id, []);
    map.get(id)!.push(row);
  });
  return map;
};

const buildRowPayload = (row: SalesTargetSummaryRow) => ({
  report_name: row.report_name,
  report_year: row.report_year,
  period_type: row.period_type ?? null,
  quarter_number: row.quarter_number ?? null,
  month_number: row.month_number ?? null,
  month_name: row.month_name ?? null,
  week_number: row.week_number,
  start_date: row.start_date,
  end_date: row.end_date,
  target_amount: Number(row.target_amount ?? 0),
  achieved_amount: Number(row.achieved_amount ?? 0),
  remaining_amount: Number(row.remaining_amount ?? 0),
  achievement_percent: Number(row.achievement_percent ?? 0),
  status: row.status ?? "achieved",
  assigned_to_name: row.assigned_to_name ?? null,
});

export const startWeeklySalesTargetSummaryScheduler = () => {
  let isRunning = false;

  const runSummaryJob = async (trigger: "startup" | "cron") => {
    if (isRunning) {
      logger.debug("Weekly sales summary skipped because another run is active", {
        trigger,
      });
      return;
    }

    isRunning = true;

    try {
      const now = new Date();
      const localDate = getScheduledSummaryDate(now, SUMMARY_TIME_ZONE, trigger);
      if (!localDate) {
        return;
      }

      const isCatchUpRun =
        trigger === "startup" && localDate !== getLocalDateKey(now, SUMMARY_TIME_ZONE);

      const locked = await acquireLock();
      if (!locked) {
        logger.debug("Weekly sales summary skipped because lock is held", {
          trigger,
          localDate,
        });
        return;
      }

      try {
        const rows = (await reportModel.getWeeklySalesTargetSummaryForDate(
          localDate,
        )) as SalesTargetSummaryRow[];

        logger.info("Weekly sales target summary run started", {
          trigger,
          localDate,
          isCatchUpRun,
          rowCount: rows.length,
        });

        const byEmployee = groupBy(rows, "assigned_to_user_id");
        for (const [userId, userRows] of byEmployee) {
          const recipient = userRows.find((row) => row.assigned_to_email);
          if (!recipient?.assigned_to_email) continue;

          const alreadySent = await reportModel.hasWeeklySalesSummarySentForAssignee({
            userId,
            localDate,
          });
          if (alreadySent) {
            logger.info("Weekly sales summary already sent to employee", { userId, localDate });
            continue;
          }

          const template = emailTemplates.weeklySalesTargetSummaryEmployee({
            recipientName: recipient.assigned_to_name || "Team Member",
            summaryDateLabel: formatDisplayDateFromKey(localDate, SUMMARY_TIME_ZONE),
            timeZone: SUMMARY_TIME_ZONE,
            rows: userRows.map(buildRowPayload),
          });

          await sendEmail({
            to: recipient.assigned_to_email,
            subject: template.subject,
            html: template.html,
            text: template.text,
          });

          logger.info("Weekly sales target summary sent to employee", {
            userId,
            email: recipient.assigned_to_email,
            localDate,
            trigger,
            isCatchUpRun,
          });

          await reportModel.markWeeklySalesSummarySentForAssignee({ userId, localDate });
        }

        const byManager = groupBy(rows, "assigned_by_user_id");
        for (const [managerId, managerRows] of byManager) {
          const recipient = managerRows.find((row) => row.assigned_by_email);
          if (!recipient?.assigned_by_email) continue;

          const alreadySent = await reportModel.hasWeeklySalesSummarySentForManager({
            userId: managerId,
            localDate,
          });
          if (alreadySent) {
            logger.info("Weekly sales summary already sent to manager", { managerId, localDate });
            continue;
          }

          const teamRows = managerRows.filter(
            (row) => row.assigned_to_user_id !== managerId,
          );
          if (!teamRows.length) continue;

          const template = emailTemplates.weeklySalesTargetSummaryManager({
            recipientName: recipient.assigned_by_name || "Sales Manager",
            summaryDateLabel: formatDisplayDateFromKey(localDate, SUMMARY_TIME_ZONE),
            timeZone: SUMMARY_TIME_ZONE,
            rows: teamRows.map(buildRowPayload),
          });

          await sendEmail({
            to: recipient.assigned_by_email,
            subject: template.subject,
            html: template.html,
            text: template.text,
          });

          logger.info("Weekly sales target summary sent to manager", {
            managerId,
            email: recipient.assigned_by_email,
            localDate,
            trigger,
            isCatchUpRun,
          });

          await reportModel.markWeeklySalesSummarySentForManager({ userId: managerId, localDate });
        }
      } finally {
        await releaseLock();
      }
    } catch (error: any) {
      logger.error("Weekly sales target summary failed", {
        trigger,
        error: error?.message,
      });
    } finally {
      isRunning = false;
    }
  };

  cron.schedule(SUMMARY_CRON_EXPRESSION, () => { void runSummaryJob("cron"); }, {
    timezone: SUMMARY_TIME_ZONE,
  });

  void runSummaryJob("startup");

  logger.info("Weekly sales target summary scheduler started", {
    timezone: SUMMARY_TIME_ZONE,
    cron: SUMMARY_CRON_EXPRESSION,
    dayOfWeek: SUMMARY_DAY_OF_WEEK,
    hour: SUMMARY_HOUR,
    minute: SUMMARY_MINUTE,
  });
};
