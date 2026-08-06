import React, { useCallback, useState } from "react";
import { DndProvider, useDrag } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import {
  LayoutList, Play, PauseCircle, CheckCircle2,
  MinusCircle, Loader2, AlertCircle,
} from "lucide-react";
import {
  useUpdateTicketStatusMutation,
  type Ticket,
  type TicketStatusCounts,
  type TicketStatus,
} from "../../../services/operations/ticketAPI";
import KanbanColumn, { DRAG_TYPE, type DragItem } from "./KanbanColumns";
import TicketCard from "./TicketCard";

const COLUMNS: {
  status: TicketStatus;
  title: string;
  icon: React.ReactNode;
  borderColor: string;
  bgColor: string;
}[] = [
  { status: "open", title: "Open", icon: <LayoutList className="w-4 h-4" />, borderColor: "border-neutral-300 dark:border-neutral-dark-300", bgColor: "bg-neutral-50 dark:bg-neutral-dark-50" },
  { status: "in_progress", title: "In Progress", icon: <Play className="w-4 h-4" />, borderColor: "border-blue-300 dark:border-sky-600", bgColor: "bg-blue-50 dark:bg-blue-dark-200/10" },
  { status: "on_hold", title: "On Hold", icon: <PauseCircle className="w-4 h-4" />, borderColor: "border-brand-300 dark:border-brand-900", bgColor: "bg-brand-50 dark:bg-brand-950/10" },
  { status: "resolved", title: "Resolved", icon: <CheckCircle2 className="w-4 h-4" />, borderColor: "border-green-300 dark:border-green-dark-100", bgColor: "bg-green-50 dark:bg-green-dark-100/10" },
  { status: "closed", title: "Closed", icon: <MinusCircle className="w-4 h-4" />, borderColor: "border-neutral-300 dark:border-neutral-dark-300", bgColor: "bg-neutral-100 dark:bg-neutral-dark-100/10" },
];

interface HoldReasonModalProps {
  targetStatus: TicketStatus;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

const HoldReasonModal: React.FC<HoldReasonModalProps> = ({ targetStatus, onConfirm, onCancel }) => {
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const isReopen = targetStatus === "open";

  const handleConfirm = () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setErr("Reason is required");
      return;
    }
    if (trimmed.length > 1000) {
      setErr("Max 1000 characters");
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-[440px] rounded-[14px] bg-white p-6 shadow-[0_24px_64px_rgba(0,0,0,0.18)] dark:bg-neutral-900">
        <h3 className="mb-1 text-[15px] font-bold text-neutral-900 dark:text-white">
          {isReopen ? "Reason for Reopening" : "Reason for Hold"}
        </h3>
        <p className="mb-4 text-[12px] text-neutral-500 dark:text-neutral-300">
          {isReopen ? "Please provide a reason for reopening this ticket." : "Please provide a reason for putting this ticket on hold."}
        </p>
        <textarea
          autoFocus
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setErr("");
          }}
          placeholder={isReopen ? "Why is this ticket being reopened?" : "Why is this ticket being put on hold?"}
          rows={4}
          maxLength={1000}
          className={`w-full resize-none rounded-lg border px-3 py-2.5 text-[13px] leading-6 outline-none transition-colors ${
            err
              ? "border-red-400 dark:border-red-500"
              : "border-neutral-200 dark:border-neutral-700"
          } bg-white text-neutral-900 placeholder:text-neutral-400 dark:bg-neutral-900 dark:text-white dark:placeholder:text-neutral-500`}
        />
        <div className="mt-1 flex justify-between">
          {err ? <p className="text-[11px] text-red-500">{err}</p> : <span />}
          <p className="text-[11px] text-neutral-400 dark:text-neutral-500">{reason.length}/1000</p>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-neutral-200 bg-transparent px-4 py-2 text-[13px] font-medium text-neutral-500 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`rounded-lg px-4 py-2 text-[13px] font-semibold transition-colors ${
              isReopen
                ? "bg-blue-600 text-white hover:bg-blue-700"
                : "bg-amber-500 text-amber-950 hover:bg-amber-400"
            }`}
          >
            {isReopen ? "Reopen Ticket" : "Put on Hold"}
          </button>
        </div>
      </div>
    </div>
  );
};

interface DraggableCardProps {
  ticket: Ticket;
  onEdit: (id: string) => void;
  onHold: (id: string) => void;
  onDetailTicket: (ticket: Ticket) => void;
  canEdit: boolean;
  canDelete: boolean;
  canChangeStatus: boolean;
  isSelected: boolean;
  onToggleSelect?: (id: string) => void;
}

const DraggableCard: React.FC<DraggableCardProps> = ({
  ticket,
  onEdit,
  onHold,
  onDetailTicket,
  canEdit,
  canDelete,
  canChangeStatus,
  isSelected,
  onToggleSelect,
}) => {
  const [{ isDragging }, drag] = useDrag<DragItem, void, { isDragging: boolean }>({
    type: DRAG_TYPE,
    item: { type: DRAG_TYPE, id: ticket.id, status: ticket.status },
    canDrag: canChangeStatus,
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  });

  const setDragRef = useCallback(
    (node: HTMLDivElement | null) => {
      drag(node);
    },
    [drag],
  );

  return (
    <div
      ref={setDragRef}
      style={{ opacity: isDragging ? 0.4 : 1 }}
      className="cursor-grab active:cursor-grabbing transition-opacity duration-150"
    >
      <TicketCard
        ticket={ticket}
        onEdit={onEdit}
        onHold={onHold}
        onDetail={onDetailTicket}
        canEdit={canEdit}
        canDelete={canDelete}
        canChangeStatus={canChangeStatus}
        isSelected={isSelected}
        onToggleSelect={onToggleSelect}
      />
    </div>
  );
};

interface TicketBoardInnerProps {
  tickets: Ticket[];
  statusCounts?: TicketStatusCounts;
  isLoading?: boolean;
  isError?: boolean;
  onRetry: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  onEditTicket: (id: string) => void;
  onDetailTicket: (ticket: Ticket) => void;
  selectedTicketIds: string[];
  onSelectionChange: (selectedIds: string[]) => void;
  canEditTicket?: boolean | ((ticket: Ticket) => boolean);
  canDeleteTicket?: boolean;
  canChangeStatus?: boolean;
}

const TicketBoardInner: React.FC<TicketBoardInnerProps> = ({
  tickets,
  statusCounts,
  isLoading = false,
  isError = false,
  onRetry,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  onEditTicket,
  onDetailTicket,
  selectedTicketIds,
  onSelectionChange,
  canEditTicket = true,
  canDeleteTicket = true,
  canChangeStatus = true,
}) => {
  const { mutate: updateStatus } = useUpdateTicketStatusMutation();
  const [pendingAction, setPendingAction] = useState<{ ticketId: string; targetStatus: TicketStatus } | null>(null);

  const handleDropWithReason = (item: DragItem, targetStatus: TicketStatus) => {
    if (!canChangeStatus) return;
    setPendingAction({ ticketId: item.id, targetStatus });
  };

  const handleDropDirect = (item: DragItem, targetStatus: TicketStatus) => {
    if (!canChangeStatus) return;
    updateStatus({ id: item.id, payload: { status: targetStatus } });
  };

  const handleHold = (ticketId: string) => {
    if (!canChangeStatus) return;
    const ticket = tickets.find((t) => t.id === ticketId);
    if (!ticket) return;
    const targetStatus: TicketStatus = ticket.status === "resolved" || ticket.status === "closed" ? "open" : "on_hold";
    setPendingAction({ ticketId, targetStatus });
  };

  const handleReasonConfirm = (reason: string) => {
    if (!canChangeStatus || !pendingAction) return;
    updateStatus({ id: pendingAction.ticketId, payload: { status: pendingAction.targetStatus, status_reason: reason } });
    setPendingAction(null);
  };

  const handleToggleSelect = (ticketId: string) => {
    onSelectionChange(
      selectedTicketIds.includes(ticketId)
        ? selectedTicketIds.filter((id) => id !== ticketId)
        : [...selectedTicketIds, ticketId],
    );
  };

  const handleLoadMore = () => {
    if (!hasMore || isLoadingMore || !onLoadMore) return;
    onLoadMore();
  };

  const handleContainerScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
    if (!hasMore || isLoadingMore || !onLoadMore) return;
    const element = event.currentTarget;
    const distanceToRight = element.scrollWidth - element.scrollLeft - element.clientWidth;
    if (distanceToRight <= 120) {
      onLoadMore();
    }
  }, [hasMore, isLoadingMore, onLoadMore]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center w-full h-64">
        <Loader2 size={24} className="animate-spin text-neutral-400 dark:text-neutral-dark-500" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-64 gap-3">
        <AlertCircle size={24} className="text-red-400" />
        <p className="text-sm text-neutral-500 dark:text-neutral-dark-500">Failed to load tickets</p>
        <button onClick={onRetry} className="text-sm font-medium text-brand-600 hover:underline">
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      {pendingAction && (
        <HoldReasonModal
          targetStatus={pendingAction.targetStatus}
          onConfirm={handleReasonConfirm}
          onCancel={() => setPendingAction(null)}
        />
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-neutral-50 p-1 dark:bg-neutral-dark-50">
        <div className="flex h-full min-h-0 min-w-0 flex-1 items-stretch gap-4 overflow-x-auto overflow-y-hidden pb-4" onScroll={handleContainerScroll}>
          {COLUMNS.map((col) => {
            const colTickets = tickets.filter((t) => t.status === col.status);
            return (
              <KanbanColumn
                key={col.status}
                title={col.title}
                status={col.status}
                count={statusCounts?.[col.status] ?? colTickets.length}
                icon={col.icon}
                borderColor={col.borderColor}
                bgColor={col.bgColor}
                onDropWithReason={handleDropWithReason}
                onDropDirect={handleDropDirect}
                onReachEnd={handleLoadMore}
              >
                {colTickets.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-10">
                    <p className="text-xs text-neutral-300 dark:text-neutral-dark-400">No tickets</p>
                  </div>
                ) : (
                  colTickets.map((ticket) => (
                    <DraggableCard
                      key={ticket.id}
                      ticket={ticket}
                      onEdit={onEditTicket}
                      onHold={handleHold}
                      onDetailTicket={onDetailTicket}
                      canEdit={typeof canEditTicket === "function" ? canEditTicket(ticket) : canEditTicket}
                      canDelete={canDeleteTicket}
                      canChangeStatus={canChangeStatus}
                      isSelected={canDeleteTicket && selectedTicketIds.includes(ticket.id)}
                      onToggleSelect={canDeleteTicket ? handleToggleSelect : undefined}
                    />
                  ))
                )}
              </KanbanColumn>
            );
          })}

          {(hasMore || isLoadingMore) && (
            <div className="flex min-w-[64px] items-center justify-center self-end pb-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                <Loader2 className={`h-4 w-4 text-neutral-400 ${isLoadingMore ? "animate-spin" : ""}`} />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

interface TicketBoardProps {
  tickets: Ticket[];
  statusCounts?: TicketStatusCounts;
  isLoading?: boolean;
  isError?: boolean;
  onRetry: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  onEditTicket: (id: string) => void;
  onDetailTicket: (ticket: Ticket) => void;
  selectedTicketIds: string[];
  onSelectionChange: (selectedIds: string[]) => void;
  canEditTicket?: boolean | ((ticket: Ticket) => boolean);
  canDeleteTicket?: boolean;
  canChangeStatus?: boolean;
}

const TicketBoard: React.FC<TicketBoardProps> = ({
  tickets,
  statusCounts,
  isLoading = false,
  isError = false,
  onRetry,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  onEditTicket,
  onDetailTicket,
  selectedTicketIds,
  onSelectionChange,
  canEditTicket = true,
  canDeleteTicket = true,
  canChangeStatus = true,
}) => {
  return (
    <DndProvider backend={HTML5Backend}>
      <TicketBoardInner
        tickets={tickets}
        statusCounts={statusCounts}
        isLoading={isLoading}
        isError={isError}
        onRetry={onRetry}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        onLoadMore={onLoadMore}
        onEditTicket={onEditTicket}
        onDetailTicket={onDetailTicket}
        selectedTicketIds={selectedTicketIds}
        onSelectionChange={onSelectionChange}
        canEditTicket={canEditTicket}
        canDeleteTicket={canDeleteTicket}
        canChangeStatus={canChangeStatus}
      />
    </DndProvider>
  );
};

export default TicketBoard;
