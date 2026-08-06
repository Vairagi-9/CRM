import { createPortal } from "react-dom";
import { type ReactNode, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  X, ClipboardList, UserRound, FolderKanban,
  CalendarDays, Clock3, CheckCircle2, Timer,
  ArrowRight, Building2, Paperclip, ExternalLink, Trash2,
} from "lucide-react";
import appToast from "@/components/common/toast";
import { api, getErrorMessage } from "@/services/api";
import { useListDocumentsQuery } from "@/services/operations/documentAPI";
import { documentEndpoints, ticketEndpoints } from "@/services/endpoints";
import { formatErrorForToast } from "@/utils/errorFormatter";
import {
  useTicketByIdQuery,
  useTicketHistoryQuery,
  DEPARTMENT_LABEL,
} from "../../../services/operations/ticketAPI";

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function getAttachmentLabel(path: string, index: number): string {
  if (!path) return `Attachment ${index + 1}`;
  if (path.startsWith("data:")) return `Attachment ${index + 1}`;

  const cleanPath = path.split("?")[0];
  const segments = cleanPath.split("/").filter(Boolean);
  return segments[segments.length - 1] || `Attachment ${index + 1}`;
}

function getAttachmentHref(path: string): string {
  if (!path || path.startsWith("data:") || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const apiBase = import.meta.env.VITE_API_URL ?? "/api";
  const serverBase = apiBase.replace(/\/api\/?$/, "/");
  return new URL(path.replace(/^\/+/, ""), serverBase).toString();
}

const STATUS_LABEL: Record<string, string> = {
  open: "Open", in_progress: "In Progress",
  on_hold: "On Hold", resolved: "Resolved", closed: "Closed",
};

const STATUS_BADGE: Record<string, string> = {
  open:        "inline-flex items-center rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 ring-1 ring-blue-500/30 dark:bg-blue-950/30 dark:text-blue-300 dark:ring-blue-800",
  in_progress: "inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950/30 dark:text-sky-300 dark:ring-sky-800",
  on_hold:     "inline-flex items-center rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 ring-1 ring-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:ring-orange-800",
  resolved:    "inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-700 ring-1 ring-green-200 dark:bg-green-950/30 dark:text-green-300 dark:ring-green-800",
  closed:      "inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:ring-neutral-dark-300",
};

const PRIORITY_BADGE: Record<string, string> = {
  low:    "inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-700 ring-1 ring-green-200 dark:bg-green-950/30 dark:text-green-300 dark:ring-green-800",
  medium: "inline-flex items-center rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 ring-1 ring-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:ring-orange-800",
  high:   "inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-red-200 dark:bg-red-950/30 dark:text-red-300 dark:ring-red-800",
  urgent: "inline-flex items-center rounded-full bg-pink-50 px-2.5 py-0.5 text-[11px] font-semibold text-pink-700 ring-1 ring-pink-200 dark:bg-pink-950/30 dark:text-pink-300 dark:ring-pink-800",
};

const METRIC_STATUS_BADGE: Record<string, string> = {
  open:        "inline-flex items-center rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600 ring-1 ring-blue-500/30 dark:bg-blue-950/30 dark:text-blue-300 dark:ring-blue-800",
  in_progress: "inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950/30 dark:text-sky-300 dark:ring-sky-800",
  on_hold:     "inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700 ring-1 ring-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:ring-orange-800",
  resolved:    "inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700 ring-1 ring-green-200 dark:bg-green-950/30 dark:text-green-300 dark:ring-green-800",
  closed:      "inline-flex items-center rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:ring-neutral-dark-300",
};

// ─────────────────────────────────────────────────────────────────────────────
// DETAIL CARD — same as TaskDetailsModal DetailCard
// ─────────────────────────────────────────────────────────────────────────────

function DetailCard({
  icon, label, value, subValue, accent = false,
}: {
  icon: ReactNode; label: string; value: string; subValue?: string; accent?: boolean;
}) {
  return (
    <div className={`rounded-xl border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100 ${accent ? "border-brand-200 bg-brand-50/50 dark:border-brand-800 dark:bg-brand-950/20" : ""}`}>
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-50 text-neutral-600 dark:bg-neutral-dark-200 dark:text-neutral-dark-900">
          {icon}
        </span>
        <div>
          <p className="text-[12px] text-neutral-600 dark:text-neutral-dark-700">{label}</p>
          <p className="mt-1 text-[17px] font-semibold leading-5 text-neutral-900 dark:text-neutral-dark-950">{value}</p>
          {subValue && <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">{subValue}</p>}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PROPS
// ─────────────────────────────────────────────────────────────────────────────

interface TicketDetailModalProps {
  ticketId: string;
  onClose:  () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export default function TicketDetailModal({ ticketId, onClose }: TicketDetailModalProps) {
  const queryClient = useQueryClient();
  const { data: ticket, isLoading: ticketLoading } = useTicketByIdQuery(ticketId);
  const { data: historyData } = useTicketHistoryQuery(ticketId, true);
  const { data: ticketDocuments = [] } = useListDocumentsQuery(
    ticketId ? { ticket_id: ticketId } : {},
  );

  // Show ticket immediately, metrics/history load in background
  const isLoading = ticketLoading;
  const metrics   = historyData?.status_metrics;
  const history   = historyData?.history ?? [];
  const attachments = useMemo(() => {
    const merged = new Set<string>();

    (ticket?.attachments ?? []).forEach((attachment) => {
      if (attachment) merged.add(attachment);
    });

    ticketDocuments.forEach((document) => {
      if (document.file_path) merged.add(document.file_path);
    });

    return Array.from(merged);
  }, [ticket?.attachments, ticketDocuments]);

  const metricEntries = metrics
    ? Object.entries(metrics.status_durations_human).filter(([, v]) => v)
    : [];

  const handleOpenAttachment = async (attachment: string) => {
    if (!attachment) {
      return;
    }

    const linkedDocument = ticketDocuments.find((document) => document.file_path === attachment);

    if (linkedDocument) {
      try {
        const { data } = await api.get<{ success: boolean; data: { downloadUrl: string } }>(
          documentEndpoints.GET_DOWNLOAD_URL(linkedDocument.id),
        );
        window.open(data.data.downloadUrl, "_blank", "noopener,noreferrer");
      } catch {
        appToast.error("Failed to open attachment");
      }
      return;
    }

    window.open(getAttachmentHref(attachment), "_blank", "noopener,noreferrer");
  };

  const handleDeleteAttachment = (attachment: string) => {
    void api.delete(ticketEndpoints.DELETE_TICKET_ATTACHMENT(ticketId), {
      data: { attachment },
    })
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ["tickets", ticketId] });
        void queryClient.invalidateQueries({ queryKey: ["tickets"] });
        void queryClient.invalidateQueries({ queryKey: ["documents", "list"] });
        appToast.success("Attachment deleted successfully");
      })
      .catch((error) => {
        const { mainMessage } = formatErrorForToast(error);
        appToast.error(mainMessage || getErrorMessage(error));
      });
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-neutral-950/60 backdrop-blur-md dark:bg-neutral-950/75"
        aria-hidden
        onClick={onClose}
      />

      {/* Scroll container */}
      <div className="relative flex h-screen w-screen items-start justify-center overflow-hidden p-3 md:p-5">
        <section className="my-2 flex h-[80vh] w-full max-w-[600px] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-[0_24px_72px_rgba(15,23,42,0.2)] dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:shadow-[0_28px_80px_rgba(0,0,0,0.45)] md:my-4">

          {/* ── Header ── */}
          <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-neutral-dark-300 dark:bg-neutral-dark-100/95">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                <ClipboardList className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="text-[17px] font-semibold text-neutral-900 dark:text-neutral-dark-950">Ticket Details</h2>
                <p className="mt-0.5 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
                  Review ownership, timeline, and status changes.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border-0 bg-neutral-50 p-0 text-neutral-600 shadow-none hover:bg-neutral-100 dark:bg-neutral-dark-200 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-300"
              aria-label="Close ticket details"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </header>

          {/* ── Body ── */}
          <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">

            {/* Loading skeleton */}
            {isLoading && (
              <div className="space-y-4">
                <div className="h-7 w-2/3 rounded-lg bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
                <div className="h-4 w-1/3 rounded-lg bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
                <div className="h-24 w-full rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="h-24 rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
                  <div className="h-24 rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
                </div>
              </div>
            )}

            {!isLoading && ticket && (
              <>
                {/* ── Title + badges ── */}
                <section className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[18px] font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950">
                        {ticket.title}
                      </h3>
                      <span className={PRIORITY_BADGE[ticket.priority] ?? ""}>
                        {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
                      </span>
                      <span className={STATUS_BADGE[ticket.status] ?? ""}>
                        {STATUS_LABEL[ticket.status] ?? ticket.status}
                      </span>
                    </div>
                    <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-neutral-500 dark:text-neutral-dark-700">
                      #{ticket.ticket_number}
                    </p>

                    {/* Description */}
                    <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-2.5 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80">
                      <div className="flex items-center gap-2 text-[12px] font-semibold text-neutral-700 dark:text-neutral-dark-900">
                        <ClipboardList className="h-4 w-4 opacity-70" />
                        Description
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-[13px] leading-5 text-neutral-600 dark:text-neutral-dark-700">
                        {ticket.description || "No description provided."}
                      </p>
                    </div>

                    {attachments.length > 0 && (
                      <div className="rounded-xl border border-neutral-200 bg-white p-2.5 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                        <div className="flex items-center gap-2 text-[12px] font-semibold text-neutral-700 dark:text-neutral-dark-900">
                          <Paperclip className="h-4 w-4 opacity-70" />
                          Attachments
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {attachments.map((attachment, index) => (
                            <div
                              key={`${attachment}-${index}`}
                              className="inline-flex max-w-full items-center gap-1"
                            >
                              <button
                                type="button"
                                className="inline-flex max-w-full items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-[12px] font-medium text-neutral-700 transition-colors hover:border-brand-300 hover:text-brand-700 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-900 dark:hover:border-brand-700 dark:hover:text-brand-300"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleOpenAttachment(attachment);
                                }}
                              >
                                <Paperclip className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{getAttachmentLabel(attachment, index)}</span>
                                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteAttachment(attachment);
                                }}
                                className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* ── Detail cards — 2-col grid ── */}
                <section className="grid gap-2 md:grid-cols-2">
                  <DetailCard
                    icon={<UserRound className="h-5 w-5" />}
                    label="Assigned To"
                    value={ticket.assignee_name || "Unassigned"}
                    subValue={ticket.assignee_email}
                  />
                  <DetailCard
                    icon={<FolderKanban className="h-5 w-5" />}
                    label="Created By"
                    value={ticket.created_by_name}
                  />
                  <DetailCard
                    icon={<Building2 className="h-5 w-5" />}
                    label="Department"
                    value={DEPARTMENT_LABEL[ticket.department] ?? ticket.department}
                  />
                  <DetailCard
                    icon={<CalendarDays className="h-5 w-5" />}
                    label="Created At"
                    value={formatDateTime(ticket.created_at)}
                  />
                  {ticket.due_date && (
                    <DetailCard
                      icon={<CalendarDays className="h-5 w-5" />}
                      label="Due Date"
                      value={formatDate(ticket.due_date)}
                    />
                  )}
                  {ticket.project_name && (
                    <DetailCard
                      icon={<FolderKanban className="h-5 w-5" />}
                      label="Project"
                      value={ticket.project_name}
                    />
                  )}
                  {ticket.resolved_at && (
                    <DetailCard
                      icon={<CheckCircle2 className="h-5 w-5" />}
                      label="Resolved At"
                      value={formatDateTime(ticket.resolved_at)}
                      accent
                    />
                  )}
                  {/* {metrics && (
                    <DetailCard
                      icon={<Clock3 className="h-5 w-5" />}
                      label="Total Resolution"
                      value={metrics.total_resolution_human}
                      subValue={`Active: ${metrics.active_resolution_human}`}
                      accent
                    />
                  )} */}
                </section>

                {/* ── Time in each status — 2-col grid ── */}
                {metrics && metricEntries.length > 0 && (
                  <section className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-neutral-900 dark:text-neutral-dark-950 mb-2.5">
                      <Timer className="h-4 w-4 opacity-70" />
                      Time in Each Status
                    </div>
                    <div className="grid gap-2 md:grid-cols-2">
                      {metricEntries.map(([status, human]) => (
                        <div
                          key={status}
                          className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50/80 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80"
                        >
                          <span className={METRIC_STATUS_BADGE[status] ?? "text-[11px] font-semibold text-neutral-600"}>
                            {STATUS_LABEL[status] ?? status}
                          </span>
                          <span className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                            {human}
                          </span>
                        </div>
                      ))}
                      {/* Current status age */}
                      <div className="flex items-center justify-between rounded-lg border border-brand-200 bg-brand-50/50 px-3 py-2 dark:border-brand-800 dark:bg-brand-950/20">
                        <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-400">Current Age</span>
                        <span className="text-[13px] font-semibold text-brand-700 dark:text-brand-300">
                          {metrics.current_status_age_human}
                        </span>
                      </div>
                    </div>
                  </section>
                )}

                {/* ── Status History ── */}
                <section className="space-y-2.5">
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    <Clock3 className="h-4.5 w-4.5 opacity-70" />
                    Status History
                  </div>
                  <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                    {/* Header row */}
                    <div className="grid min-w-[520px] grid-cols-[1fr_1fr_1.2fr] gap-3 border-b border-neutral-200 bg-neutral-50 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-neutral-500 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-700">
                      <div>Status</div>
                      <div>Changed By</div>
                      <div>Timestamp</div>
                    </div>
                    {/* Rows */}
                    <div className="max-h-[200px] overflow-auto">
                      <div className="min-w-[520px] divide-y divide-neutral-200 dark:divide-neutral-dark-300">
                        {history.length === 0 ? (
                          <div className="px-3 py-4 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
                            No history yet
                          </div>
                        ) : (
                          history.map((entry, i) => (
                            <div
                              key={i}
                              className="grid grid-cols-[1fr_1fr_1.2fr] gap-3 px-3 py-2.5 text-[12px] text-neutral-700 dark:text-neutral-dark-900"
                            >
                              {/* Status transition */}
                              <div className="flex items-center gap-1 flex-wrap">
                                {entry.from_status && (
                                  <>
                                    <span className={METRIC_STATUS_BADGE[entry.from_status] ?? "text-[10px] font-semibold text-neutral-500"}>
                                      {STATUS_LABEL[entry.from_status] ?? entry.from_status}
                                    </span>
                                    <ArrowRight className="h-3 w-3 text-neutral-400 flex-shrink-0" />
                                  </>
                                )}
                                <span className={METRIC_STATUS_BADGE[entry.to_status] ?? "text-[10px] font-semibold text-neutral-500"}>
                                  {STATUS_LABEL[entry.to_status] ?? entry.to_status}
                                </span>
                              </div>
                              {/* Changed by */}
                              <div className="font-medium break-words">{entry.changed_by_name}</div>
                              {/* Timestamp + duration + reason */}
                              <div className="space-y-1">
                                <div className="text-neutral-500 dark:text-neutral-dark-700">
                                  {formatDateTime(entry.changed_at)}
                                </div>
                                {entry.stayed_in_status_human && (
                                  <div className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-500 dark:bg-neutral-dark-200 dark:text-neutral-dark-700">
                                    <Timer className="h-2.5 w-2.5" />
                                    {entry.stayed_in_status_human}
                                  </div>
                                )}
                                {entry.reason && (
                                  <p className="text-[11px] italic text-orange-600 dark:text-orange-400">
                                    "{entry.reason}"
                                  </p>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}
          </div>
        </section>
      </div>
    </div>,
    document.body
  );
}
