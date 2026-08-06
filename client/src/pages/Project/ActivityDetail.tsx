import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CalendarDays,
  User,
  Layers,
  FileText,
  Download,
  ExternalLink,
  Loader2,
  Paperclip,
  Pencil,
  ClipboardList,
  Clock3,
} from "lucide-react";

import Button from "@/components/common/Button";
import SidePanel from "../../components/common/SidePanel";
import ActivityCommentsWrapper from "./ActivityCommentsWrapper";
import EditActivityForm from "../../components/form/project/EditActivityForm";

import {
  useGetActivityByIdQuery,
  useGetProjectByIdQuery,
} from "@/services/operations/project/api";
import { useListDocumentsQuery } from "@/services/operations/documentAPI";
import { api } from "@/services/api";
import { documentEndpoints } from "@/services/endpoints";
import appToast from "@/components/common/toast";

type ActivityAuthState = {
  auth?: {
    user?: {
      role?: string;
    };
    permissions?: string[];
  };
};

function formatReadableDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatReadableDateTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatDocumentSize(size?: number) {
  if (!size || size <= 0) return null;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function DetailCard({
  icon,
  label,
  value,
  subValue,
  accent = false,
  onClick,
  actionLabel,
  className,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  subValue?: string;
  accent?: boolean;
  onClick?: () => void;
  actionLabel?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100 ${
        accent ? "border-brand-200 bg-brand-50/50 dark:border-brand-800 dark:bg-brand-950/20" : ""
      } ${onClick ? "text-left transition-transform hover:-translate-y-[1px]" : "cursor-default text-left"} ${className ?? ""}`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-50 text-neutral-600 dark:bg-neutral-dark-200 dark:text-neutral-dark-900">
          {icon}
        </span>
        <div>
          <p className="text-[12px] text-neutral-600 dark:text-neutral-dark-700">{label}</p>
          <p className="mt-1 text-[17px] font-semibold leading-5 text-neutral-900 dark:text-neutral-dark-950">{value}</p>
          {subValue ? <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">{subValue}</p> : null}
          {actionLabel ? <p className="mt-1 text-[11px] font-medium text-brand-600 dark:text-brand-300">{actionLabel}</p> : null}
        </div>
      </div>
    </button>
  );
}

const ActivityDetailSkeleton = () => (
  <div className="min-h-full space-y-4 pb-4 md:pb-6">
    <div className="card rounded-2xl border border-neutral-200/90 p-4 shadow-[0_16px_40px_rgba(15,23,42,0.08)] dark:border-neutral-dark-300">
      <div className="space-y-3">
        <div className="h-10 w-32 rounded-lg bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
        <div className="h-8 w-56 rounded-lg bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
        <div className="h-4 w-40 rounded-lg bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
      </div>
    </div>
    <div className="grid gap-4 lg:grid-cols-[1.45fr_0.95fr]">
      <div className="space-y-4">
        <div className="card rounded-2xl p-5">
          <div className="h-5 w-32 rounded-lg bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
          <div className="mt-4 h-28 w-full rounded-xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
        </div>
      </div>
      <div className="space-y-4">
        <div className="card h-64 rounded-2xl p-5" />
      </div>
    </div>
  </div>
);

const ActivityDetail = () => {
  const { activityId, projectId } = useParams<{ projectId: string; activityId: string }>();
  const navigate = useNavigate();
  const resolvedActivityId = activityId ?? "";
  const auth = useSelector((state: ActivityAuthState) => state.auth);
  const role = auth?.user?.role;
  const permissions: string[] = auth?.permissions || [];
  const hasPermission = (perm: string) =>
    role === "super_admin" ||
    permissions.includes("*") ||
    permissions.includes(perm);

  const canEditActivity =
    hasPermission("activity:update:all") ||
    hasPermission("activity:update:own");

  const { data, isLoading, isError } = useGetActivityByIdQuery(resolvedActivityId);
  const { data: projectData } = useGetProjectByIdQuery(data?.data?.project_id);
  const { data: activityFiles = [], isLoading: documentsLoading } = useListDocumentsQuery(
    { activities_id: resolvedActivityId },
    { enabled: !!resolvedActivityId }
  );
  const activity = data?.data;
  const canUpdateActivity = Boolean(activity?.permissions?.canUpdate ?? canEditActivity);

  const [openPanel, setOpenPanel] = useState(false);
  const [panelType, setPanelType] = useState<"edit" | null>(null);
  const [openingDocumentId, setOpeningDocumentId] = useState<string | null>(null);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState<string | null>(null);
  const leftTopContentRef = useRef<HTMLDivElement>(null);
  const rightColumnRef = useRef<HTMLDivElement>(null);
  const [commentsHeight, setCommentsHeight] = useState<number | undefined>();

  useLayoutEffect(() => {
    const updateCommentsHeight = () => {
      if (window.innerWidth < 1280) {
        setCommentsHeight(undefined);
        return;
      }

      const leftTopHeight = leftTopContentRef.current?.getBoundingClientRect().height ?? 0;
      const rightColumnHeight = rightColumnRef.current?.getBoundingClientRect().height ?? 0;
      const commentsGap = 12;
      const nextHeight = Math.max(320, rightColumnHeight - leftTopHeight - commentsGap);

      setCommentsHeight(nextHeight);
    };

    updateCommentsHeight();

    const resizeObserver = new ResizeObserver(updateCommentsHeight);
    if (leftTopContentRef.current) resizeObserver.observe(leftTopContentRef.current);
    if (rightColumnRef.current) resizeObserver.observe(rightColumnRef.current);

    window.addEventListener("resize", updateCommentsHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateCommentsHeight);
    };
  }, [activityFiles.length, activity?.description]);

  const handleOpenDocument = async (documentId: string) => {
    try {
      setOpeningDocumentId(documentId);
      const { data } = await api.get<{
        success: boolean;
        data: { downloadUrl: string };
      }>(documentEndpoints.GET_DOWNLOAD_URL(documentId));

      window.open(data.data.downloadUrl, "_blank", "noopener,noreferrer");
    } finally {
      setOpeningDocumentId(null);
    }
  };

  const handleDownloadDocument = async (documentId: string, fileName?: string) => {
    try {
      setDownloadingDocumentId(documentId);
      const { data } = await api.get<{
        success: boolean;
        data: { downloadUrl: string };
      }>(documentEndpoints.GET_DOWNLOAD_URL(documentId));

      const url = data.data.downloadUrl;

      // Fetch the file as a blob so browser downloads it instead of opening it
      const resp = await fetch(url, { credentials: "omit" });
      if (!resp.ok) throw new Error("Failed to fetch file");
      const blob = await resp.blob();

      const blobUrl = window.URL.createObjectURL(blob);
      const a = window.document.createElement("a");
      a.href = blobUrl;
      a.download = fileName ?? "";
      a.rel = "noopener noreferrer";
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10_000);
    } catch {
      // fallback: open in new tab (if blob fetch failed)
      try {
        const { data } = await api.get<{ success: boolean; data: { downloadUrl: string } }>(
          documentEndpoints.GET_DOWNLOAD_URL(documentId),
        );
        window.open(data.data.downloadUrl, "_blank", "noopener,noreferrer");
      } catch {
        appToast.error("Failed to download file");
      }
    } finally {
      setDownloadingDocumentId(null);
    }
  };

  if (!resolvedActivityId) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-medium text-neutral-700 dark:text-neutral-300">No activity selected</p>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Please select an activity to view details</p>
        </div>
      </div>
    );
  }
  
  if (isLoading) return <ActivityDetailSkeleton />;
  
  if (isError) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-medium text-red-600 dark:text-red-400">Error loading activity</p>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Please try again later</p>
        </div>
      </div>
    );
  }
  
  if (!activity) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-medium text-neutral-700 dark:text-neutral-300">Activity not found</p>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">This activity may have been deleted</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full space-y-4 pb-4 md:pb-6">
      <div className="w-full space-y-4">
        {/* HEADER CARD */}
        <div className="card rounded-2xl border border-neutral-200/90 p-4 shadow-[0_16px_40px_rgba(15,23,42,0.08)] dark:border-neutral-dark-300">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 space-y-3">
              <Button
                type="button"
                variant="secondary"
                className="h-10 rounded-lg px-3 text-[13px]"
                onClick={() => projectId ? navigate(`/projects/${projectId}?tab=activity`) : navigate(-1)}
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Activities
              </Button>
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950">
                  {activity.name}
                </h1>
                {activity.project_name && (
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-neutral-500" />
                    <p className="text-sm font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-dark-700">
                      {activity.project_name}
                    </p>
                  </div>
                )}
                <p className="max-w-3xl text-sm leading-6 text-neutral-600 dark:text-neutral-dark-700">
                  View activity details, timeline, documents, and discussions in one place.
                </p>
              </div>
            </div>

            {canUpdateActivity && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-10 rounded-lg px-3 text-[13px]"
                  onClick={() => {
                    setPanelType("edit");
                    setOpenPanel(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* MAIN CONTENT GRID */}
        <div className="grid items-stretch gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.95fr)]">
          {/* LEFT COLUMN */}
          <div className="flex h-full flex-col min-h-0 space-y-3">
            <div ref={leftTopContentRef} className="flex flex-col space-y-3">
              {/* DESCRIPTION */}
              {activity.description && (
              <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-dark-300">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  <ClipboardList className="h-4.5 w-4.5 opacity-70" />
                  Activity Overview
                </div>
                <div className="mt-3 rounded-xl border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-neutral-500 dark:text-neutral-dark-700">
                    Description
                  </p>
                  <div className="mt-2 max-h-[280px] overflow-y-auto pr-1">
                    <p className="whitespace-pre-wrap text-sm leading-6 text-neutral-700 dark:text-neutral-dark-900">
                      {activity.description}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* TIMELINE CARDS */}
            <section className="grid gap-4 md:grid-cols-2">
              {activity.expected_start_date && (
                <DetailCard
                  icon={<CalendarDays className="h-5 w-5" />}
                  label="Start Date"
                  value={formatReadableDate(activity.expected_start_date)}
                />
              )}
              {activity.expected_end_date && (
                <DetailCard
                  icon={<CalendarDays className="h-5 w-5" />}
                  label="End Date"
                  value={formatReadableDate(activity.expected_end_date)}
                />
              )}
            </section>
          </div>

            {/* COMMENTS */}
            <section
              className="card rounded-2xl border border-neutral-200/90 overflow-hidden dark:border-neutral-dark-300 flex flex-col flex-1 min-h-0"
              style={commentsHeight ? { height: commentsHeight, maxHeight: commentsHeight } : undefined}
            >
              <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-dark-300">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  <ClipboardList className="h-4.5 w-4.5 opacity-70" />
                  Comments & Discussion
                </div>
                <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
                  Collaborate and discuss activity progress.
                </p>
              </div>
              <div className="flex-1 min-h-0">
                <ActivityCommentsWrapper
                  activityId={resolvedActivityId}
                  mentionableUsers={projectData?.data?.assigned_to ?? []}
                />
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN - SIDEBAR */}
          <div ref={rightColumnRef} className="flex flex-col min-h-0 space-y-4 xl:sticky xl:top-4">
            {/* ACTIVITY INFO */}
            <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-dark-300">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950 mb-4">
                <User className="h-4.5 w-4.5 opacity-70" />
                Activity Info
              </div>
              <div className="space-y-3">
                {activity.project_name && activity.project_id && (
                  <button
                    type="button"
                    onClick={() => navigate(`/projects/${activity.project_id}`)}
                    className="flex w-full items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50/50 p-3 text-left transition-all hover:border-brand-200 hover:bg-brand-50/30 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/50 dark:hover:border-brand-500/40 dark:hover:bg-brand-950/20"
                  >
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-neutral-600 dark:bg-neutral-dark-100 dark:text-neutral-dark-900">
                      <Layers className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-dark-700">Project</p>
                      <p className="mt-0.5 text-[14px] font-semibold text-neutral-900 dark:text-neutral-dark-950">{activity.project_name}</p>
                      <p className="mt-1 text-[11px] font-medium text-brand-600 dark:text-brand-400">View project →</p>
                    </div>
                  </button>
                )}
                {activity.created_by_name && (
                  <div className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50/50 p-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/50">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-neutral-600 dark:bg-neutral-dark-100 dark:text-neutral-dark-900">
                      <User className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-dark-700">Created By</p>
                      <p className="mt-0.5 text-[14px] font-semibold text-neutral-900 dark:text-neutral-dark-950">{activity.created_by_name}</p>
                    </div>
                  </div>
                )}
                <div className={`grid gap-3 ${activity.created_at && activity.updated_at ? 'sm:grid-cols-2' : ''}`}>
                  {activity.created_at && (
                    <div className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50/50 p-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/50">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-neutral-600 dark:bg-neutral-dark-100 dark:text-neutral-dark-900">
                        <Calendar className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-dark-700">Created At</p>
                        <p className="mt-0.5 text-[14px] font-semibold text-neutral-900 dark:text-neutral-dark-950">{formatReadableDate(activity.created_at)}</p>
                        <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-dark-700">{formatReadableDateTime(activity.created_at)}</p>
                      </div>
                    </div>
                  )}
                  {activity.updated_at && (
                    <div className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50/50 p-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/50">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-neutral-600 dark:bg-neutral-dark-100 dark:text-neutral-dark-900">
                        <Clock3 className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-dark-700">Last Updated</p>
                        <p className="mt-0.5 text-[14px] font-semibold text-neutral-900 dark:text-neutral-dark-950">{formatReadableDate(activity.updated_at)}</p>
                        <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-dark-700">{formatReadableDateTime(activity.updated_at)}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* DOCUMENTS - SIDEBAR */}
            <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-dark-300">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  <Paperclip className="h-4.5 w-4.5 opacity-70" />
                  Documents
                </div>
                {activityFiles.length > 0 && (
                  <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                    {activityFiles.length}
                  </span>
                )}
              </div>
              <p className="text-[12px] text-neutral-500 dark:text-neutral-dark-700 mb-4">
                Files attached to this activity.
              </p>

              {documentsLoading ? (
                <div className="rounded-xl border border-dashed border-neutral-200 px-4 py-6 text-center text-[12px] text-neutral-500 dark:border-neutral-dark-300 dark:text-neutral-dark-700">
                  Loading documents...
                </div>
              ) : activityFiles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-neutral-200 px-4 py-6 text-center dark:border-neutral-dark-300">
                  <FileText className="mx-auto h-7 w-7 text-neutral-300 dark:text-neutral-dark-700" />
                  <p className="mt-2 text-[12px] font-medium text-neutral-700 dark:text-neutral-dark-900">No documents</p>
                  <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-dark-700">Upload from edit form</p>
                </div>
              ) : (
                <div className="max-h-[240px] space-y-2.5 overflow-y-auto pr-1">
                  {activityFiles.map((activityFile) => (
                    <div
                      key={activityFile.id}
                      className="group rounded-lg border border-neutral-200 bg-neutral-50/70 p-3 transition-all hover:border-brand-200 hover:bg-brand-50/30 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80 dark:hover:border-brand-500/40 dark:hover:bg-brand-950/20"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 dark:bg-neutral-dark-100">
                          <FileText className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950">
                            {activityFile.file_name}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-neutral-500 dark:text-neutral-dark-700">
                            {formatDocumentSize(activityFile.file_size) && (
                              <span>{formatDocumentSize(activityFile.file_size)}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                          onClick={() => void handleOpenDocument(activityFile.id)}
                          disabled={openingDocumentId === activityFile.id}
                        >
                          {openingDocumentId === activityFile.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <ExternalLink className="h-3 w-3" />
                          )}
                          View
                        </button>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                          onClick={() => void handleDownloadDocument(activityFile.id, activityFile.file_name)}
                          disabled={downloadingDocumentId === activityFile.id}
                        >
                          {downloadingDocumentId === activityFile.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Download className="h-3 w-3" />
                          )}
                          Download
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>


          </div>
        </div>
      </div>

      {/* SIDE PANEL */}
      <SidePanel
        open={openPanel}
        onClose={() => setOpenPanel(false)}
        title={panelType === "edit" ? "Edit Activity" : "Activity"}
      >
        {panelType === "edit" && (
          <EditActivityForm
            activity={activity}
            onSuccess={() => setOpenPanel(false)}
          />
        )}
      </SidePanel>
    </div>
  );
};

export default ActivityDetail;
