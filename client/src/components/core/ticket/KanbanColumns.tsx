import React, { useCallback, useRef } from "react";
import { useDrop } from "react-dnd";
import { type TicketStatus } from "../../../services/operations/ticketAPI";

// ─────────────────────────────────────────────────────────────────────────────
// DnD CONSTANTS & TYPES
// ─────────────────────────────────────────────────────────────────────────────

export const DRAG_TYPE = "TICKET" as const;

export interface DragItem {
  type:   typeof DRAG_TYPE;
  id:     string;
  status: TicketStatus;
}

// ─────────────────────────────────────────────────────────────────────────────
// DROP RULES — matches backend STATUS_TRANSITIONS exactly
//
// | From        | Allowed targets                    |
// |-------------|------------------------------------|
// | open        | in_progress                        |
// | in_progress | on_hold, resolved, closed          |
// | on_hold     | in_progress                        |
// | resolved    | open (reopen), closed              |
// | closed      | open (reopen)                      |
// ─────────────────────────────────────────────────────────────────────────────

const DROP_RULES: Record<TicketStatus, TicketStatus[]> = {
  open:        ["in_progress"],
  in_progress: ["on_hold", "resolved", "closed"],
  on_hold:     ["in_progress"],
  resolved:    ["open", "closed"],
  closed:      ["open"],
};

export function canDrop(from: TicketStatus, to: TicketStatus): boolean {
  if (from === to) return false;
  return DROP_RULES[from]?.includes(to) ?? false;
}

// Transitions that require status_reason before proceeding.
export function requiresReason(from: TicketStatus, to: TicketStatus): boolean {
  if (to === "on_hold") return true;
  if ((from === "resolved" || from === "closed") && to === "open") return true;
  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface KanbanColumnProps {
  title:              string;
  status:             TicketStatus;
  count?:             number;
  icon:               React.ReactNode;
  borderColor:        string;
  bgColor:            string;
  headerBorderColor?: string;
  children?:          React.ReactNode;
  onDropWithReason:   (item: DragItem, targetStatus: TicketStatus) => void;
  onDropDirect:       (item: DragItem, targetStatus: TicketStatus) => void;
  onReachEnd?:        () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

const KanbanColumn: React.FC<KanbanColumnProps> = ({
  title,
  status,
  count = 0,
  icon,
  borderColor,
  bgColor,
  children,
  onDropWithReason,
  onDropDirect,
  onReachEnd,
}) => {
  const onDrop = useCallback(
    (item: DragItem) => {
      if (!canDrop(item.status, status)) return;
      if (requiresReason(item.status, status)) {
        onDropWithReason(item, status);
      } else {
        onDropDirect(item, status);
      }
    },
    [status, onDropWithReason, onDropDirect]
  );

  const [{ isOver, isAllowed }, drop] = useDrop<
    DragItem,
    void,
    { isOver: boolean; isAllowed: boolean }
  >({
    accept:  DRAG_TYPE,
    canDrop: (item) => canDrop(item.status, status),
    drop:    (item) => onDrop(item),
    collect: (monitor) => ({
      isOver:    monitor.isOver(),
      isAllowed: monitor.canDrop(),
    }),
  });

  const ref = useRef<HTMLDivElement>(null);
  drop(ref);

  const handleScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
    if (!onReachEnd) return;
    const element = event.currentTarget;
    const distanceToBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    if (distanceToBottom <= 120) {
      onReachEnd();
    }
  }, [onReachEnd]);

  const dropFeedback =
    isOver && isAllowed  ? "ring-2 ring-green-400 bg-green-50/40 dark:bg-green-900/20" :
    isOver && !isAllowed ? "ring-2 ring-red-400 bg-red-50/40 dark:bg-red-900/20"       :
    "";

  return (
    <div
      ref={ref}
      className={`flex h-full min-h-0 flex-col self-stretch overflow-hidden rounded-xl border ${borderColor} ${bgColor} w-[340px] flex-shrink-0 transition-all duration-150 lg:w-[360px] xl:w-[380px] ${dropFeedback}`}
    >
      {/* Header */}
      <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-dark-300">
        <span className="text-neutral-500 dark:text-neutral-dark-500">{icon}</span>
        <span className="text-sm font-semibold text-neutral-800 dark:text-neutral-dark-950">
          {title}
        </span>
        <span className="ml-1 text-sm font-semibold text-neutral-400 dark:text-neutral-dark-500">
          {count}
        </span>
        {isOver && (
          <span className={`ml-auto text-xs font-medium ${isAllowed ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400"}`}>
            {isAllowed ? "Drop here" : "Not allowed"}
          </span>
        )}
      </div>

      {/* Cards */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3" onScroll={handleScroll}>
        {children}
      </div>
    </div>
  );
};

export default KanbanColumn;
