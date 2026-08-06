import { useState, useEffect } from "react";
import {
  User,
  UserCheck,
  Calendar,
  Clock,
  CheckCircle,
  FolderOpen,
  ChevronDown,
  Play,
  PauseCircle,
  RotateCcw,
  CheckCheck,
  XCircle,
  Pencil,
  Trash2,
  Building2,
} from "lucide-react";
import {
  useUpdateTicketStatusMutation,
  useDeleteTicketMutation,
  DEPARTMENT_LABEL,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from "../../../services/operations/ticketAPI";
import { canDrop } from "./KanbanColumns";

// ─── Props ────────────────────────────────────────────────────────────────────

export interface TicketCardProps {
  ticket:          Ticket;
  onEdit:          (id: string) => void;
  onHold:          (id: string) => void;
  onDetail:        (ticket: Ticket) => void;
  canChangeStatus?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  isSelected?:     boolean;
  onToggleSelect?: (id: string) => void;
}

// ─── Dark mode hook ───────────────────────────────────────────────────────────

function useDarkMode(): boolean {
  const [dark, setDark] = useState(
    () => document.documentElement.classList.contains("dark")
  );
  useEffect(() => {
    const observer = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains("dark"))
    );
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);
  return dark;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function truncateDescription(text: string, wordLimit = 10): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= wordLimit) return text;
  return words.slice(0, wordLimit).join(" ") + "…";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isPastDue(iso: string): boolean {
  return new Date(iso) < new Date();
}

function isReopened(ticket: Ticket): boolean {
  return (
    ticket.status === "open" &&
    (ticket.resolved_at !== null || ticket.closed_at !== null)
  );
}

// ─── Priority Badge ───────────────────────────────────────────────────────────

const priorityStyles: Record<
  TicketPriority,
  {
    label: string;
    light: { bg: string; color: string; border: string };
    dark:  { bg: string; color: string; border: string };
  }
> = {
  low:    { label: "Low",    light: { bg: "#86efac", color: "#14532d", border: "#4ade80" }, dark: { bg: "#166534", color: "#bbf7d0", border: "#15803d" } },
  medium: { label: "Medium", light: { bg: "#fed7aa", color: "#7c2d12", border: "#fb923c" }, dark: { bg: "#7c2d12", color: "#fed7aa", border: "#ea580c" } },
  high:   { label: "High",   light: { bg: "#fca5a5", color: "#7f1d1d", border: "#f87171" }, dark: { bg: "#7f1d1d", color: "#fecaca", border: "#991b1b" } },
  urgent: { label: "Urgent", light: { bg: "#fbcfe8", color: "#831843", border: "#f472b6" }, dark: { bg: "#831843", color: "#fbcfe8", border: "#db2777" } },
};

function PriorityBadge({ priority, dark }: { priority: TicketPriority; dark: boolean }) {
  const cfg = priorityStyles[priority];
  const s = dark ? cfg.dark : cfg.light;
  return (
    <span style={{ backgroundColor: s.bg, color: s.color, border: `1px solid ${s.border}`, padding: "2px 10px", borderRadius: "999px", fontSize: "11px", fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0, display: "inline-flex", alignItems: "center" }}>
      {cfg.label}
    </span>
  );
}

// ─── Date Chip ────────────────────────────────────────────────────────────────

const chipStyles = {
  default:  { light: { bg: "#f3f4f6", border: "#9ca3af", color: "#374151", labelColor: "#6b7280" }, dark: { bg: "#1f2937", border: "#4b5563", color: "#d1d5db", labelColor: "#9ca3af" } },
  due:      { light: { bg: "#fee2e2", border: "#f87171", color: "#991b1b", labelColor: "#dc2626" }, dark: { bg: "#450a0a", border: "#7f1d1d", color: "#fca5a5", labelColor: "#f87171" } },
  resolved: { light: { bg: "#dcfce7", border: "#4ade80", color: "#14532d", labelColor: "#16a34a" }, dark: { bg: "#052e16", border: "#166534", color: "#86efac", labelColor: "#4ade80" } },
};

function DateChip({ label, date, icon, variant = "default", dark }: {
  label: string; date: string; icon: React.ReactNode;
  variant?: keyof typeof chipStyles; dark: boolean;
}) {
  const s = dark ? chipStyles[variant].dark : chipStyles[variant].light;
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "3px 8px", borderRadius: "6px", border: `1px solid ${s.border}`, backgroundColor: s.bg, color: s.color, fontSize: "11px", fontWeight: 500 }}>
      <span style={{ opacity: 0.8, display: "flex" }}>{icon}</span>
      <span style={{ textTransform: "uppercase", letterSpacing: "0.05em", fontSize: "10px", fontWeight: 700, color: s.labelColor }}>{label}</span>
      <span>{formatDate(date)}</span>
    </div>
  );
}

// ─── Reason Block ─────────────────────────────────────────────────────────────

interface ReasonBlockProps {
  ticket:      Ticket;
  dark:        boolean;
  toStatus:    string;
  label:       string;
  icon:        React.ReactNode;
  bgLight:     string;
  bgDark:      string;
  borderLight: string;
  borderDark:  string;
  titleLight:  string;
  titleDark:   string;
  iconLight:   string;
  iconDark:    string;
  bodyLight:   string;
  bodyDark:    string;
}

function ReasonBlock({
  ticket, dark, toStatus, label, icon,
  bgLight, bgDark, borderLight, borderDark,
  titleLight, titleDark, iconLight, iconDark,
  bodyLight, bodyDark,
}: ReasonBlockProps) {
  const [open, setOpen] = useState(false);

  const latestReason = [...(ticket.status_history ?? [])]
    .reverse()
    .find((h) => h.to_status === toStatus)?.reason ?? null;

  const displayReason = latestReason ?? "No reason provided";
  const isNoReason    = latestReason === null;

  const bg         = dark ? bgDark      : bgLight;
  const border     = dark ? borderDark  : borderLight;
  const titleColor = dark ? titleDark   : titleLight;
  const iconColor  = dark ? iconDark    : iconLight;
  const bodyColor  = isNoReason
    ? (dark ? "#6b7280" : "#9ca3af")
    : (dark ? bodyDark  : bodyLight);

  return (
    <div style={{ borderRadius: "8px", border: `2px solid ${border}`, backgroundColor: bg, overflow: "hidden" }}>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "none", border: "none", cursor: "pointer" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: titleColor, fontSize: "12px", fontWeight: 700 }}>
          <span style={{ color: iconColor, display: "flex" }}>{icon}</span>
          {label}
        </div>
        <ChevronDown
          size={13}
          style={{ color: iconColor, transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}
        />
      </button>
      {open && (
        <p style={{
          padding: "6px 12px 12px",
          fontSize: "12px",
          lineHeight: 1.6,
          color: bodyColor,
          borderTop: `2px solid ${border}`,
          margin: 0,
          fontStyle: isNoReason ? "italic" : "normal",
        }}>
          {displayReason}
        </p>
      )}
    </div>
  );
}

// ─── Action Button ────────────────────────────────────────────────────────────

const btnStyles = {
  default: { light: { bg: "#f3f4f6", border: "#9ca3af", color: "#374151", hoverBg: "#e5e7eb" }, dark: { bg: "#1f2937", border: "#4b5563", color: "#d1d5db", hoverBg: "#374151" } },
  blue:    { light: { bg: "#dbeafe", border: "#60a5fa", color: "#1e3a8a", hoverBg: "#bfdbfe" }, dark: { bg: "#0f2044", border: "#2563eb", color: "#93c5fd", hoverBg: "#1e3a5f" } },
  green:   { light: { bg: "#dcfce7", border: "#4ade80", color: "#14532d", hoverBg: "#bbf7d0" }, dark: { bg: "#052e16", border: "#16a34a", color: "#86efac", hoverBg: "#0d4a25" } },
  yellow:  { light: { bg: "#fed7aa", border: "#fb923c", color: "#7c2d12", hoverBg: "#fdba74" }, dark: { bg: "#1a0a00", border: "#ea580c", color: "#fed7aa", hoverBg: "#2d1200" } },
  red:     { light: { bg: "#FEE2E2", border: "#f472b6", color: "#991B1B", hoverBg: "#fbcfe8" }, dark: { bg: "#1a0010", border: "#db2777", color: "#fbcfe8", hoverBg: "#2d0020" } },
};

function ActionButton({ icon, label, variant = "default", dark, onClick }: {
  icon: React.ReactNode; label: string;
  variant?: keyof typeof btnStyles; dark: boolean; onClick?: (e: React.MouseEvent) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const s = dark ? btnStyles[variant].dark : btnStyles[variant].light;
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "5px 10px", borderRadius: "7px", border: `1px solid ${s.border}`, backgroundColor: hovered ? s.hoverBg : s.bg, color: s.color, fontSize: "11.5px", fontWeight: 600, cursor: "pointer", transition: "background-color 0.15s", whiteSpace: "nowrap" }}
    >
      <span style={{ display: "flex", flexShrink: 0 }}>{icon}</span>
      {label}
    </button>
  );
}

// ─── Ticket Card ──────────────────────────────────────────────────────────────

const TicketCard: React.FC<TicketCardProps> = ({
  ticket,
  onEdit,
  onHold,
  onDetail,
  canChangeStatus = false,
  canEdit = false,
  canDelete = false,
  isSelected = false,
  onToggleSelect,
}) => {
  const dark = useDarkMode();
  const { mutate: updateStatus } = useUpdateTicketStatusMutation();
  const { mutate: deleteTicket } = useDeleteTicketMutation();

  const {
    id,
    title,
    description,
    priority,
    status,
    department,
    assignee_name,
    created_by_name,
    project_name,
    created_at,
    due_date,
    resolved_at,
  } = ticket;

  const reopened = isReopened(ticket);

  const isDue = due_date
    ? isPastDue(due_date) && status !== "resolved" && status !== "closed"
    : false;

  // Direct status update — no reason needed
  const setStatus = (e: React.MouseEvent, s: TicketStatus) => {
    if (!canChangeStatus) return;
    e.stopPropagation();
    updateStatus({ id, payload: { status: s } });
  };

  const metaLabelColor       = dark ? "#9ca3af" : "#6b7280";
  const metaValueColor       = dark ? "#f3f4f6" : "#111827";
  const metaIconColor        = dark ? "#6b7280" : "#9ca3af";
  const descColor            = dark ? "#9ca3af" : "#6b7280";
  const dividerColor         = dark ? "#374151" : "#e5e7eb";
  const selectionBorderColor = isSelected
    ? (dark ? "#60a5fa" : "#2563eb")
    : undefined;

  return (
    <div
      className="bg-neutral-0 dark:bg-neutral-dark-100 border border-neutral-200 dark:border-neutral-dark-300 rounded-lg shadow-card p-3.5 flex flex-col gap-3 group cursor-pointer"
      style={selectionBorderColor ? { borderColor: selectionBorderColor, boxShadow: dark ? "0 0 0 1px #60a5fa" : "0 0 0 1px #2563eb" } : undefined}
      onClick={() => onDetail(ticket)}
    >

      {/* Top row */}
      <div className="flex items-start gap-2">
        {onToggleSelect && (
          <button
            type="button"
            aria-label={isSelected ? "Deselect ticket" : "Select ticket"}
            aria-pressed={isSelected}
            onClick={(e) => { e.stopPropagation(); onToggleSelect(id); }}
            className={`mt-0.5 inline-flex h-[18px] w-[18px] items-center justify-center rounded border transition-colors ${
              isSelected
                ? "border-brand-600 bg-brand-600 text-white"
                : "border-neutral-300 bg-white text-transparent dark:border-neutral-dark-400 dark:bg-neutral-dark-100"
            }`}
          >
            <CheckCheck size={11} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          {reopened && (
            <span style={{
              display: "inline-flex", alignItems: "center",
              fontSize: "9px", fontWeight: 700,
              padding: "1px 6px", borderRadius: "999px",
              marginBottom: "4px",
              background: dark ? "#1e3a5f" : "#dbeafe",
              color: dark ? "#93c5fd" : "#1e3a8a",
              border: `1px solid ${dark ? "#2563eb" : "#60a5fa"}`,
              letterSpacing: "0.05em",
            }}>
              R · Reopened
            </span>
          )}
          <p className="break-words text-[13.5px] font-semibold leading-snug text-neutral-900 dark:text-neutral-dark-950">
            {title || <span className="italic font-normal text-neutral-400">Untitled ticket</span>}
          </p>
          {description && (
            <p className="mt-0.5 leading-relaxed" style={{ fontSize: "12px", color: descColor }}>
              {truncateDescription(description)}
            </p>
          )}
        </div>
        <PriorityBadge priority={priority} dark={dark} />
      </div>

      {/* Meta */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5" style={{ fontSize: "12px" }}>
          <User size={12} style={{ color: metaIconColor, flexShrink: 0 }} />
          <span style={{ color: metaLabelColor }}>Assigned to:</span>
          <span style={{ fontWeight: 600, color: metaValueColor }}>{assignee_name}</span>
        </div>
        <div className="flex items-center gap-1.5" style={{ fontSize: "12px" }}>
          <UserCheck size={12} style={{ color: metaIconColor, flexShrink: 0 }} />
          <span style={{ color: metaLabelColor }}>Created by:</span>
          <span style={{ fontWeight: 600, color: metaValueColor }}>{created_by_name}</span>
        </div>
        {project_name && (
          <div className="flex items-center gap-1.5" style={{ fontSize: "12px" }}>
            <FolderOpen size={12} style={{ color: metaIconColor, flexShrink: 0 }} />
            <span style={{ color: metaLabelColor }}>Project:</span>
            <span style={{ fontWeight: 600, color: metaValueColor, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {project_name}
            </span>
          </div>
        )}
        <div className="flex items-center gap-1.5" style={{ fontSize: "12px" }}>
          <Building2 size={12} style={{ color: metaIconColor, flexShrink: 0 }} />
          <span style={{ color: metaLabelColor }}>Department:</span>
          <span style={{ fontWeight: 600, color: metaValueColor }}>
            {DEPARTMENT_LABEL[department] ?? department}
          </span>
        </div>
      </div>

      {/* Date chips */}
      <div className="flex flex-wrap gap-1.5">
        <DateChip label="Created" date={created_at} icon={<Calendar size={10} />} variant="default" dark={dark} />
        {due_date && (
          <DateChip label="Due" date={due_date} icon={<Clock size={10} />} variant={isDue ? "due" : "default"} dark={dark} />
        )}
        {status === "resolved" && resolved_at && (
          <DateChip label="Resolved" date={resolved_at} icon={<CheckCircle size={10} />} variant="resolved" dark={dark} />
        )}
      </div>

      {/* Hold reason */}
      {status === "on_hold" && (
        <ReasonBlock
          ticket={ticket}
          dark={dark}
          toStatus="on_hold"
          label="Hold reason"
          icon={<PauseCircle size={13} />}
          bgLight="#fff7ed"     bgDark="#1a0a00"
          borderLight="#fb923c" borderDark="#ea580c"
          titleLight="#7c2d12"  titleDark="#fed7aa"
          iconLight="#ea580c"   iconDark="#fb923c"
          bodyLight="#9a3412"   bodyDark="#fdba74"
        />
      )}

      {/* Reopen reason */}
      {reopened && (
        <ReasonBlock
          ticket={ticket}
          dark={dark}
          toStatus="open"
          label="Reopen reason"
          icon={<RotateCcw size={13} />}
          bgLight="#eff6ff"     bgDark="#0f2044"
          borderLight="#60a5fa" borderDark="#2563eb"
          titleLight="#1e3a8a"  titleDark="#93c5fd"
          iconLight="#2563eb"   iconDark="#60a5fa"
          bodyLight="#1e40af"   bodyDark="#93c5fd"
        />
      )}

      {/* Divider */}
      <div style={{ height: "1px", backgroundColor: dividerColor }} />

      {/* Action buttons — synced with DROP_RULES transitions */}
      <div className="flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>

        {/* open → in_progress */}
        {canChangeStatus && status === "open" && (
          <ActionButton icon={<Play size={11} />} label="Start" variant="blue" dark={dark}
            onClick={(e) => setStatus(e, "in_progress")}
          />
        )}

        {/* in_progress → on_hold (requires reason) */}
        {canChangeStatus && status === "in_progress" && (
          <ActionButton icon={<PauseCircle size={11} />} label="Hold" variant="yellow" dark={dark}
            onClick={(e) => { e.stopPropagation(); onHold(id); }}
          />
        )}

        {/* in_progress → resolved */}
        {canChangeStatus && status === "in_progress" && (
          <ActionButton icon={<CheckCheck size={11} />} label="Complete" variant="green" dark={dark}
            onClick={(e) => setStatus(e, "resolved")}
          />
        )}

        {/* in_progress → closed */}
        {canChangeStatus && canDrop(status, "closed") && status !== "resolved" && (
          <ActionButton icon={<XCircle size={11} />} label="Close" variant="red" dark={dark}
            onClick={(e) => setStatus(e, "closed")}
          />
        )}

        {/* resolved → closed */}
        {canChangeStatus && status === "resolved" && (
          <ActionButton icon={<XCircle size={11} />} label="Close" variant="red" dark={dark}
            onClick={(e) => setStatus(e, "closed")}
          />
        )}

        {/* on_hold → in_progress */}
        {canChangeStatus && status === "on_hold" && (
          <ActionButton icon={<Play size={11} />} label="Resume" variant="blue" dark={dark}
            onClick={(e) => setStatus(e, "in_progress")}
          />
        )}

        {/* resolved → open (reopen, requires reason) */}
        {canChangeStatus && status === "resolved" && (
          <ActionButton icon={<RotateCcw size={11} />} label="Reopen" variant="blue" dark={dark}
            onClick={(e) => { e.stopPropagation(); onHold(id); }}
          />
        )}

        {/* closed → open (reopen, requires reason) */}
        {canChangeStatus && status === "closed" && (
          <ActionButton icon={<RotateCcw size={11} />} label="Reopen" variant="blue" dark={dark}
            onClick={(e) => { e.stopPropagation(); onHold(id); }}
          />
        )}

        {canEdit && (
          <ActionButton icon={<Pencil size={11} />} label="Edit" variant="default" dark={dark}
            onClick={(e) => { e.stopPropagation(); onEdit(id); }}
          />
        )}

        {canDelete && (
          <ActionButton icon={<Trash2 size={11} />} label="Delete" variant="red" dark={dark}
            onClick={(e) => { e.stopPropagation(); deleteTicket(id); }}
          />
        )}
      </div>
    </div>
  );
};

export default TicketCard;
