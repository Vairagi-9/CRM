const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

const toValidDate = (value: unknown) => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value as string);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatContactName = (followUp: any) =>
  String(followUp.contact_name || followUp.title || "Contact").trim();

const buildReminderData = (followUp: any, reminderType: "next_follow_up_due_soon" | "closing_date_due_soon", date: Date) => ({
  type: reminderType,
  followUpId: followUp.id,
  contactId: followUp.reference_contact_id,
  contactType: followUp.contact_type,
  contactName: formatContactName(followUp),
  status: followUp.status,
  dueDate: date.toISOString(),
  eventKey: `${reminderType}:${followUp.contact_type}:${followUp.reference_contact_id}:${date.toISOString()}`,
});

const sendFollowUpReminderNotificationsUsecase = ({
  followUpModel,
  notificationModel,
  sendNotificationUsecase,
  logger,
}: any) => {
  return async () => {
    const now = new Date();
    const dueSoonCutoff = new Date(now.getTime() + ONE_DAY_IN_MS);
    const followUps = await followUpModel.findDueSoonReminders(now, dueSoonCutoff);

    let sentCount = 0;

    for (const followUp of followUps) {
      const recipientUserId = typeof followUp.created_by === "string" ? followUp.created_by.trim() : "";
      if (!recipientUserId) continue;

      const reminders: Array<{
        type: "next_follow_up_due_soon" | "closing_date_due_soon";
        title: string;
        body: string;
        date: Date;
      }> = [];

      const nextFollowUpDate = toValidDate(followUp.next_follow_up_date);
      if (nextFollowUpDate && nextFollowUpDate > now && nextFollowUpDate <= dueSoonCutoff) {
        reminders.push({
          type: "next_follow_up_due_soon",
          title: "Follow Up Due Soon",
          body: `${formatContactName(followUp)} has a next follow up within 24 hours.`,
          date: nextFollowUpDate,
        });
      }

      const closingDate = toValidDate(followUp.closing_date);
      if (closingDate && closingDate > now && closingDate <= dueSoonCutoff) {
        reminders.push({
          type: "closing_date_due_soon",
          title: "Closing Date Due Soon",
          body: `${formatContactName(followUp)} has a closing date within 24 hours.`,
          date: closingDate,
        });
      }

      for (const reminder of reminders) {
        const data = buildReminderData(followUp, reminder.type, reminder.date);
        const alreadySent = await notificationModel.existsByEvent({
          userId: recipientUserId,
          type: reminder.type,
          eventKey: data.eventKey,
        });

        if (alreadySent) continue;

        try {
          await sendNotificationUsecase({
            userId: recipientUserId,
            title: reminder.title,
            body: reminder.body,
            data,
          });
          sentCount++;
        } catch (error: any) {
          logger.error("Failed to send follow up reminder notification", {
            followUpId: followUp.id,
            recipientUserId,
            reminderType: reminder.type,
            error: error?.message,
          });
        }
      }
    }

    return {
      dueSoonCount: followUps.length,
      sentCount,
    };
  };
};

export default sendFollowUpReminderNotificationsUsecase;
