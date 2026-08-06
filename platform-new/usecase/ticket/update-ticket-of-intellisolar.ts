import { TicketPriority, TicketStatus } from "../../enums";

const updateTicketOfIntellisolarUsecaseFactory = ({ticketModel,NotFoundError,ValidationError,logger,}: any) => {
  return async (ticketId: string,data: Record<string, any>,user: { id: string }) => {
    const ticket = await ticketModel.findOne({where: { ticket_id: ticketId },});

    if (!ticket) {
    logger.warn("No CRM ticket found for intellisolar sync", { ticketId});
    throw new NotFoundError(`No CRM ticket found for ticket_id '${ticketId}'. It must be synced/created first.`);
    }

    const updateData: Record<string, any> = {};
    let statusHistoryEntry: Record<string, any> | null = null;

    for (const field of ["name","email","phone_number","title","description"]) {
      if (field in data) {
        updateData[field] = data[field];
      }
    }

    if ("priority" in data) {
      if (!Object.values(TicketPriority).includes(data.priority)) {
        throw new ValidationError(`Invalid ticket priority '${data.priority}'.`);
      }
      updateData.priority = data.priority;
    }

    if ("status" in data) {
      if (!Object.values(TicketStatus).includes(data.status)) {
        throw new ValidationError(`Invalid ticket status '${data.status}'.`);
      }

      if (String(data.status) !== String(ticket.status)) {
        const nextStatus = String(data.status);
        const changedAt = new Date();

        updateData.status = nextStatus;

        statusHistoryEntry = {
          from_status: ticket.status,
          to_status: nextStatus,
          reason: data.reason ?? null,
          changed_by: user.id,
          changed_at: changedAt.toISOString(),
        };

        if (nextStatus === "resolved") {
          updateData.resolved_at = changedAt.toISOString();
        } else if (nextStatus === "closed") {
          updateData.closed_at = changedAt.toISOString();
        } else if (nextStatus === "open") {
          updateData.resolved_at = null;
          updateData.closed_at = null;
        }
      }
    }

    if (Object.keys(updateData).length === 0) {
      return ticket;
    }

    updateData.updated_by = user.id;

    const updated = await ticketModel.update(ticket.id, updateData);

    if (!updated) {
      throw new ValidationError("Failed to update ticket.");
    }

    const ticketWithHistory = statusHistoryEntry
      ? await ticketModel.appendStatusHistory(updated.id, statusHistoryEntry)
      : updated;

    logger.info("CRM ticket synced from Intellisolar update", {ticketId,fields: Object.keys(updateData) });

    return ticketWithHistory ?? updated;
  };
};

export default updateTicketOfIntellisolarUsecaseFactory;
