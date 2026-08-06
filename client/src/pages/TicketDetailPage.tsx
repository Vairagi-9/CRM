import React, { useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ExternalLink,
  FolderKanban,
  Paperclip,
  Pencil,
  Trash2,
  Timer,
  UserRound,
} from "lucide-react";
import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import TicketFormPanel from "@/components/core/ticket/TicketFormPanel";
import TicketCommentsWrapper from "@/components/core/ticket/TicketCommentsWrapper";
import appToast from "@/components/common/toast";
import { api } from "@/services/api";
import { useDeleteDocumentMutation } from "@/services/operations/documentAPI";
import { documentEndpoints } from "@/services/endpoints";
import {
  DEPARTMENT_LABEL,
  useDeleteTicketMutation,
  useTicketByIdQuery,
  useTicketHistoryQuery,
} from "@/services/operations/ticketAPI";
import { useAppSelector } from "@/store/hooks";
import type { TicketFormValues } from "@/components/core/ticket/AddTicket";


function hasTicketPermission(
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
  ...requiredPermissions: string[]
) {
  return Boolean(
    currentUserRole === "super_admin" ||
    permissions?.includes("*") ||
    permissions?.includes("ticket:manage") ||
    requiredPermissions.some((permission) => permissions?.includes(permission)),
  );
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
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

function dataUrlToBlob(dataUrl: string): Blob | null {
  const [metadata, content] = dataUrl.split(",");

  if (!metadata || !content) {
    return null;
  }

  const mimeType = metadata.match(/data:(.*?);base64/)?.[1] || "application/octet-stream";
  const binary = window.atob(content);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new Blob([bytes], { type: mimeType });
}

function ticketToFormValues(ticket: NonNullable<ReturnType<typeof useTicketByIdQuery>["data"]>): Partial<TicketFormValues> {
  return {
    ticket_name: ticket.title,
    description: ticket.description,
    priority: ticket.priority,
    department_id: ticket.department,
    project_id: ticket.project_id ?? "",
    project_name: ticket.project_name ?? "",
    due_date: ticket.due_date ? ticket.due_date.split("T")[0] : "",
    attachments: [],
    assigned_to: ticket.assigned_to,
    assigned_to_name: ticket.assignee_name,
  };
}

const STATUS_LABEL: Record<string, string> = {
  open: "Open",
  in_progress: "In Progress",
  on_hold: "On Hold",
  resolved: "Resolved",
  closed: "Closed",
};

const STATUS_BADGE: Record<string, string> = {
  open: "inline-flex items-center rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 ring-1 ring-blue-500/30 dark:bg-blue-950/30 dark:text-blue-300 dark:ring-blue-800",
  in_progress: "inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950/30 dark:text-sky-300 dark:ring-sky-800",
  on_hold: "inline-flex items-center rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 ring-1 ring-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:ring-orange-800",
  resolved: "inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-700 ring-1 ring-green-200 dark:bg-green-950/30 dark:text-green-300 dark:ring-green-800",
  closed: "inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:ring-neutral-dark-300",
};

const PRIORITY_BADGE: Record<string, string> = {
  low: "inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-700 ring-1 ring-green-200 dark:bg-green-950/30 dark:text-green-300 dark:ring-green-800",
  medium: "inline-flex items-center rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 ring-1 ring-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:ring-orange-800",
  high: "inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-red-200 dark:bg-red-950/30 dark:text-red-600 dark:ring-red-300",
  urgent: "inline-flex items-center rounded-full bg-pink-50 px-2.5 py-0.5 text-[11px] font-semibold text-pink-700 ring-1 ring-pink-200 dark:bg-pink-950/30 dark:text-pink-600 dark:ring-pink-300",
};

const METRIC_STATUS_BADGE: Record<string, string> = {
  open: "inline-flex items-center rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600 ring-1 ring-blue-500/30 dark:bg-blue-950/30 dark:text-blue-300 dark:ring-blue-800",
  in_progress: "inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950/30 dark:text-sky-300 dark:ring-sky-800",
  on_hold: "inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700 ring-1 ring-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:ring-orange-800",
  resolved: "inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700 ring-1 ring-green-200 dark:bg-green-950/30 dark:text-green-300 dark:ring-green-800",
  closed: "inline-flex items-center rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:ring-neutral-dark-300",
};

function DetailCard({
  icon,
  label,
  value,
  subValue,
  accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue?: string;
  accent?: boolean;
}) {
  return (
    <div className={`rounded-xl border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-900 ${accent ? "border-brand-200 bg-brand-50/50 dark:border-brand-800 dark:bg-brand-950/20" : ""}`}>
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-50 text-neutral-600 dark:bg-neutral-dark-200 dark:text-neutral-dark-900">
          {icon}
        </span>
        <div>
          <p>{label}</p>
          <p>{value}</p>
          {subValue && <p>{subValue}</p>}
        </div>
      </div>
    </div>
  );
}

const TicketDetailPage: React.FC = () => {
  const { ticketId } = useParams<{ ticketId: string }>();
  const navigate = useNavigate();
  const resolvedTicketId = ticketId ?? "";
  const queryClient = useQueryClient();
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const isPermissionsReady = permissions !== null;
  const canReadTicket = hasTicketPermission(
    currentUserRole,
    permissions,
    "ticket:read:all",
    "ticket:read:assigned",
  );
  const canReadDocuments =
    currentUserRole === "super_admin" ||
    permissions?.includes("*") ||
    permissions?.includes("documents:read");
  const canEditTicket = hasTicketPermission(currentUserRole, permissions, "ticket:update:all", "ticket:update:assigned");
  const canDeleteTicket = hasTicketPermission(currentUserRole, permissions, "ticket:delete", "ticket:delete:all");

  const { data: ticket, isLoading: ticketLoading } = useTicketByIdQuery(resolvedTicketId);
  const { data: historyData } = useTicketHistoryQuery(resolvedTicketId, Boolean(resolvedTicketId));
  const deleteTicketMutation = useDeleteTicketMutation();
  const { data: ticketDocuments = [] } = useQuery({
    queryKey: ["tickets", resolvedTicketId, "documents"],
    enabled: Boolean(resolvedTicketId) && canReadDocuments,
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: Array<{ id: string; file_path: string }> }>(
        documentEndpoints.LIST_DOCUMENTS,
        { params: { ticket_id: resolvedTicketId } },
      );

      return data.data ?? [];
    },
    staleTime: 30_000,
  });
  const deleteDocumentMutation = useDeleteDocumentMutation();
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

  const metrics = historyData?.status_metrics;
  const history = historyData?.history ?? [];
  const metricEntries = metrics
    ? Object.entries(metrics.status_durations_human).filter(([, value]) => value)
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

    if (attachment.startsWith("data:")) {
      const blob = dataUrlToBlob(attachment);

      if (!blob) {
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      return;
    }

    window.open(getAttachmentHref(attachment), "_blank", "noopener,noreferrer");
  };

  const handleDeleteAttachment = (attachment: string) => {
    const linkedDocument = ticketDocuments.find((document) => document.file_path === attachment);

    if (!linkedDocument) {
      const nextAttachments = ticket?.attachments.filter((item) => item !== attachment) ?? [];

      void api.patch(`/tickets/${resolvedTicketId}`, { attachments: nextAttachments })
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: ["tickets", resolvedTicketId] });
          void queryClient.invalidateQueries({ queryKey: ["tickets"] });
          appToast.success("Attachment deleted successfully");
        })
        .catch(() => {
          appToast.error("Failed to delete attachment");
        });
      return;
    }

    deleteDocumentMutation.mutate(linkedDocument.id, {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: ["tickets", resolvedTicketId] });
        void queryClient.invalidateQueries({ queryKey: ["tickets"] });
        void queryClient.invalidateQueries({ queryKey: ["documents", "list"] });
        appToast.success("Attachment deleted successfully");
      },
      onError: () => {
        appToast.error("Failed to delete attachment");
      },
    });
  };

  if (!ticketId) {
    return <Navigate to="/tickets" replace />;
  }

  if (!isPermissionsReady) {
    return (
      <div className="flex min-h-[320px] items-center justify-center px-4 py-6 md:px-6">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-brand-600 dark:border-neutral-dark-300 dark:border-t-brand-400" />
      </div>
    );
  }

  if (!canReadTicket) {
    return (
      <div className="min-h-full bg-neutral-50 px-4 py-5 dark:bg-neutral-dark-50 md:px-6">
        <div className="mx-auto max-w-12xl">
          <div className="rounded-3xl border border-dashed border-neutral-300 bg-white p-8 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
            <h1 className="text-2xl font-semibold tracking-tight">Ticket Details</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
              You do not have permission to view ticket details. Ask an administrator for
              <span className="mx-1 font-medium text-neutral-800 dark:text-neutral-200">ticket:read:all</span>
              or
              <span className="mx-1 font-medium text-neutral-800 dark:text-neutral-200">ticket:read:assigned</span>
              access.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-neutral-50 dark:bg-neutral-dark-50">
      <div className="mx-auto max-w-12xl space-y-4">
        <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-900">
            {ticketLoading && (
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

            {!ticketLoading && !ticket && (
              <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-dark-300 dark:text-neutral-dark-700">
                Ticket not found.
              </div>
            )}

            {!ticketLoading && ticket && (
              <>
                <section className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[22px] font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950">
                        {ticket.title}
                      </h2>
                      <span className={PRIORITY_BADGE[ticket.priority] ?? ""}>
                        {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
                      </span>
                      <span className={STATUS_BADGE[ticket.status] ?? ""}>
                        {STATUS_LABEL[ticket.status] ?? ticket.status}
                      </span>
                      {(canEditTicket || canDeleteTicket) && (
                        <div className="ml-auto flex items-center gap-2">
                          {canEditTicket ? (
                            <Button
                              type="button"
                              variant="secondary"
                              className="h-10 rounded-lg px-3 text-[13px]"
                              onClick={() => setEditOpen(true)}
                            >
                              <Pencil className="h-4 w-4" />
                              Edit
                            </Button>
                          ) : null}
                          {canDeleteTicket ? (
                            <Button
                              type="button"
                              variant="danger"
                              className="h-10 rounded-lg px-3 text-[13px]"
                              onClick={() => setDeleteOpen(true)}
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </Button>
                          ) : null}
                        </div>
                      )}
                    </div>
                    <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-neutral-500 dark:text-neutral-dark-700">
                      #{ticket.ticket_number}
                    </p>

                    <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3 dark:border-neutral-dark-300 dark:bg-neutral-900">
                      <div className="flex items-center gap-2 text-[12px] font-semibold text-neutral-700 dark:text-neutral-dark-900 ">
                        <ClipboardList className="h-4 w-4 opacity-70" />
                        Description
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-[13px] leading-5 text-neutral-600 dark:text-neutral-dark-700">
                        {ticket.description || "No description provided."}
                      </p>
                    </div>

                    {attachments.length > 0 && (
                      <div className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-dark-300 dark:bg-neutral-900">
                        <div className="flex items-center gap-2 text-[12px] font-semibold text-neutral-700 dark:text-neutral-dark-900">
                          <Paperclip className="h-4 w-4 opacity-70" />
                          Attachments
                        </div>
                        <div className="mt-2 flex flex-col gap-2 dark:bg-neutral-900">
                          {attachments.map((attachment, index) => (
                            <div
                              key={`${attachment}-${index}`}
                              className="flex w-full min-w-0 items-center gap-2"
                            >
                              <button
                                type="button"
                                onClick={() => void handleOpenAttachment(attachment)}
                                className="inline-flex min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-left text-[12px] font-medium text-neutral-700 transition-colors hover:border-brand-300 hover:text-brand-700 dark:border-neutral-dark-300 dark:bg-neutral-900 dark:text-neutral-dark-900 dark:hover:border-brand-700 dark:hover:text-brand-300"
                              >
                                <Paperclip className="h-3.5 w-3.5 shrink-0" />
                                <span className="min-w-0 flex-1 truncate">{getAttachmentLabel(attachment, index)}</span>
                                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAttachment(attachment)}
                                disabled={deleteDocumentMutation.isPending}
                                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-red-400  p-2 text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-400 dark:text-red-600"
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

                <section className="grid gap-3 md:grid-cols-2">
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
                      subValue={ticket.project_id ? `Project linked` : undefined}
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
                </section>

                {ticket.project_id && ticket.project_name && (
                  <div className="flex justify-start">
                    <Link
                      to={`/projects/${ticket.project_id}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:border-brand-300 hover:text-brand-700 dark:border-neutral-dark-300 dark:text-neutral-dark-900 dark:hover:border-brand-700 dark:hover:text-brand-300"
                    >
                      View Project
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}

                {metrics && metricEntries.length > 0 && (
                  <section className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-dark-300 dark:bg-neutral-900">
                    <div className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-neutral-900 dark:text-neutral-dark-950 ">
                      <Timer className="h-4 w-4 opacity-70" />
                      Time in Each Status
                    </div>
                    <div className="grid gap-2 md:grid-cols-2">
                      {metricEntries.map(([status, human]) => (
                        <div
                          key={status}
                          className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50/80 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-900"
                        >
                          <span className={METRIC_STATUS_BADGE[status] ?? "text-[11px] font-semibold text-neutral-600"}>
                            {STATUS_LABEL[status] ?? status}
                          </span>
                          <span className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                            {human}
                          </span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between rounded-lg border border-brand-200 bg-brand-50/50 px-3 py-2 dark:border-brand-800 dark:bg-brand-950/20">
                        <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-400">Current Age</span>
                        <span className="text-[13px] font-semibold text-brand-700 dark:text-brand-300">
                          {metrics.current_status_age_human}
                        </span>
                      </div>
                    </div>
                  </section>
                )}

                <section className="space-y-2.5">
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950 ">
                    <Clock3 className="h-4.5 w-4.5 opacity-70" />
                    Status History
                  </div>
                  <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-900">
                    <div className="grid min-w-[520px] grid-cols-[1fr_1fr_1.2fr] gap-3 border-b border-neutral-200 bg-neutral-50 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-neutral-500 dark:border-neutral-dark-300 dark:dark:bg-neutral-900 dark:text-neutral-dark-700">
                      <div>Status</div>
                      <div>Changed By</div>
                      <div>Timestamp</div>
                    </div>
                    <div className="max-h-[280px] overflow-auto">
                      <div className="min-w-[520px] divide-y divide-neutral-200 dark:divide-neutral-dark-300">
                        {history.length === 0 ? (
                          <div className="px-3 py-4 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
                            No history yet
                          </div>
                        ) : (
                          history.map((entry, index) => (
                            <div
                              key={`${entry.changed_at}-${index}`}
                              className="grid grid-cols-[1fr_1fr_1.2fr] gap-3 px-3 py-2.5 text-[12px] text-neutral-700 dark:text-neutral-dark-900"
                            >
                              <div className="flex flex-wrap items-center gap-1">
                                {entry.from_status && (
                                  <>
                                    <span className={METRIC_STATUS_BADGE[entry.from_status] ?? "text-[10px] font-semibold text-neutral-500"}>
                                      {STATUS_LABEL[entry.from_status] ?? entry.from_status}
                                    </span>
                                    <ArrowRight className="h-3 w-3 flex-shrink-0 text-neutral-400" />
                                  </>
                                )}
                                <span className={METRIC_STATUS_BADGE[entry.to_status] ?? "text-[10px] font-semibold text-neutral-500"}>
                                  {STATUS_LABEL[entry.to_status] ?? entry.to_status}
                                </span>
                              </div>
                              <div className="break-words font-medium">{entry.changed_by_name}</div>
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

        <section className="card rounded-2xl border border-neutral-200/90 overflow-hidden dark:border-neutral-dark-300 flex flex-col h-[500px] min-h-0">
          <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-dark-300">
            <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
              <ClipboardList className="h-4.5 w-4.5 opacity-70" />
              Comments & Discussion
            </div>
            <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
              Collaborate and discuss ticket progress.
            </p>
          </div>
          <div className="flex-1 min-h-0">
            <TicketCommentsWrapper ticketId={resolvedTicketId} />
          </div>
        </section>

        <TicketFormPanel
          open={editOpen && Boolean(ticket)}
          onClose={() => setEditOpen(false)}
          isEdit={true}
          ticketId={ticket?.id}
          initialValues={ticket ? ticketToFormValues(ticket) : undefined}
        />

        <ConfirmationDialog
          open={deleteOpen}
          onClose={() => {
            if (!deleteTicketMutation.isPending) {
              setDeleteOpen(false);
            }
          }}
          onConfirm={() => {
            if (!resolvedTicketId) return;
            deleteTicketMutation.mutate(resolvedTicketId, {
              onSuccess: () => {
                setDeleteOpen(false);
                navigate("/tickets");
              },
            });
          }}
          title="Delete ticket?"
          message="This will permanently delete the ticket record."
          confirmText="Delete"
          cancelText="Cancel"
          type="danger"
          isLoading={deleteTicketMutation.isPending}
        />
      </div>
    </div>
  );
};

export default TicketDetailPage;
