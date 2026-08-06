import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import Input from "@/components/common/Input";
import ActivityComments, { type Comment } from "@/pages/Project/ActivityComments";
import {
  useCreateCommentMutation,
  useGetCommentsQuery,
} from "@/services/operations/project/api";
import { uploadCommentAudio } from "@/components/core/comments/uploadCommentAudio";
import { uploadCommentFile } from "@/components/core/comments/uploadCommentFile";
import { api } from "@/services/api";
import { documentEndpoints } from "@/services/endpoints";
import { useDownloadDocument, useGetTaskDocumentsQuery, useGetDocumentsByPathsQuery, useDeleteDocumentMutation } from "@/services/operations/documentAPI";
import type { AppDocument } from "@/types/document";
import {
  getStoredTaskContactLink,
  useDeleteTaskMutation,
  useGetContactByIdForTaskQuery,
  useGetTaskDetailsQuery,
  useGetTaskHistoryQuery,
  useTrackTaskTimeMutation,
  useGetTaskAssigneesQuery,
} from "@/services/operations/tasksAPI";
import {
  canDeleteTasks,
  canEditAssignedTaskFields,
  canTrackTaskTime,
  formatReadableDate,
  formatReadableDateTime,
  formatTaskDuration,
  formatTaskPriority,
  formatTaskStatus,
  getInitials,
  taskPriorityBadgeStyles,
  taskStatusBadgeStyles,
} from "@/pages/tasks/taskUiShared";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { openTaskEdit } from "@/store/taskSlice";
import type { ReactNode } from "react";
import { useMemo, useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Download,
  ExternalLink,
  FileText,
  FolderKanban,
  Loader2,
  Paperclip,
  Pencil,
  Trash2,
  UserRound,
} from "lucide-react";
import TaskCreateDrawer from "./TaskCreateDrawer";

const UUID_LIKE_PATTERN = /^[<{(]?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}[>})]?$/i;

function normalizePossibleUserId(value?: string | null) {
  if (!value) return "";
  return value.trim().replace(/^[<{(]+|[>})]+$/g, "");
}

function getReadablePersonLabel(value?: string, fallback = "System") {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (UUID_LIKE_PATTERN.test(trimmed)) return fallback;
  return trimmed;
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
  valueClassName,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  subValue?: string;
  accent?: boolean;
  onClick?: () => void;
  actionLabel?: string;
  className?: string;
  valueClassName?: string;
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
          <p className={`mt-1 text-[17px] font-semibold leading-5 ${valueClassName ?? "text-neutral-900 dark:text-neutral-dark-950"}`}>{value}</p>
          {subValue ? <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">{subValue}</p> : null}
          {actionLabel ? <p className="mt-1 text-[11px] font-medium text-brand-600 dark:text-brand-300">{actionLabel}</p> : null}
        </div>
      </div>
    </button>
  );
}

interface TaskCommentsWrapperProps {
  taskId: string;
}

interface TaskCommentsResponse {
  data?: Comment[];
  meta?: {
    pagination?: {
      hasNext?: boolean;
      total?: number;
    };
  };
}

const TaskCommentsWrapper: React.FC<TaskCommentsWrapperProps> = ({ taskId }) => {
  const [page, setPage] = useState(1);
  const [comments, setComments] = useState<Comment[]>([]);
  const limit = 10;

  const { data, isFetching } = useGetCommentsQuery({
    entity_name: "task",
    entity_id: taskId,
    page,
    limit,
  }) as {
    data?: TaskCommentsResponse;
    isFetching: boolean;
  };

  const { data: assignees = [] } = useGetTaskAssigneesQuery();
  const { mutateAsync: createComment } = useCreateCommentMutation();
  const apiData = data?.data;
  const meta = data?.meta?.pagination;

  const normalizedComments = useMemo<Comment[]>(
    () =>
      Array.isArray(apiData)
        ? [...apiData].reverse().map((comment: any) => ({
            id: comment.id,
            message: comment.content,
            created_by: comment.author_name || "Unknown",
            created_by_id: comment.author_id,
            created_at: comment.created_at,
            author_avatar_url: comment.author_avatar_url || null,
            audio: comment.audio || null,
            files: Array.isArray(comment.files) ? comment.files : [],
          }))
        : [],
    [apiData],
  );

  const mentionableUsers = useMemo(() => {
    return assignees.map((user) => ({
      id: user.id,
      full_name: user.full_name,
      designation: undefined,
      avatar_url: null,
    }));
  }, [assignees]);

  useEffect(() => {
    setPage(1);
    setComments([]);
  }, [taskId]);

  useEffect(() => {
    if (!Array.isArray(apiData)) {
      if (page === 1 && comments.length > 0) {
        setComments([]);
      }
      return;
    }

    if (page === 1) {
      setComments(normalizedComments);
      return;
    }

    setComments((prev) => {
      const merged = [...normalizedComments, ...prev];
      const seen = new Set<string>();
      return merged.filter((comment) => {
        if (seen.has(comment.id)) return false;
        seen.add(comment.id);
        return true;
      });
    });
  }, [apiData, comments.length, normalizedComments, page]);

  const loadMore = () => {
    if (meta?.hasNext && !isFetching) {
      setPage((prev) => prev + 1);
    }
  };

  const handleSend = async ({
    message,
    audioFile,
    audioDurationSeconds,
    files,
  }: {
    message: string;
    audioFile?: File | null;
    audioDurationSeconds?: number | null;
    files?: File[];
  }) => {
    const audio = audioFile
      ? await uploadCommentAudio({
          entityId: taskId,
          entityName: "task",
          file: audioFile,
          durationSeconds: audioDurationSeconds,
        })
      : undefined;

    const uploadedFiles = files?.length
      ? await Promise.all(
          files.map((file) =>
            uploadCommentFile({
              entityId: taskId,
              entityName: "task",
              file,
            }),
          ),
        )
      : undefined;

    const response = await createComment({
      entity_name: "task",
      entity_id: taskId,
      comment: message.trim() ? message.trim() : undefined,
      audio,
      files: uploadedFiles,
    });

    if (response?.data) {
      const c = response.data as any;
      const newComment: Comment = {
        id: c.id,
        message: c.content ?? c.comment ?? message.trim() ?? "",
        created_by: c.author_name ?? c.author?.name ?? "You",
        created_by_id: c.author_id ?? c.created_by,
        created_at: c.created_at || new Date().toISOString(),
        author_avatar_url: c.author_avatar_url ?? c.author?.avatar_url ?? null,
        audio: c.audio ?? null,
        files: Array.isArray(c.files) ? c.files : [],
      };
      
      setComments((prev) => {
        if (prev.some(existing => existing.id === newComment.id)) return prev;
        return [...prev, newComment];
      });
    }
  };

  return (
    <ActivityComments
      comments={comments}
      mentionableUsers={mentionableUsers}
      loadMore={loadMore}
      hasMore={Boolean(meta?.hasNext)}
      isLoadingMore={isFetching}
      onSend={handleSend}
      total={meta?.total}
    />
  );
};

export default function TaskDetailsPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const permissionContext = useMemo(
    () => ({ currentUserId, currentUserRole, permissions }),
    [currentUserId, currentUserRole, permissions],
  );
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { data: task, isLoading } = useGetTaskDetailsQuery(taskId);
  const { data: taskHistory = [] } = useGetTaskHistoryQuery(taskId);
  const { data: taskDocuments = [], isLoading: documentsLoading } = useGetTaskDocumentsQuery({
    taskId: task?.id,
  });
  const { data: fallbackDocuments = [], isLoading: fallbackLoading } = useGetDocumentsByPathsQuery(
    task?.files && task.files.length > 0 ? task.files : []
  );
  const trackTimeMutation = useTrackTaskTimeMutation();
  const deleteTaskMutation = useDeleteTaskMutation();
  const downloadDocumentMutation = useDownloadDocument();
  const deleteDocumentMutation = useDeleteDocumentMutation();
  const [documentToDelete, setDocumentToDelete] = useState<string | null>(null);
  const [timeMinutes, setTimeMinutes] = useState("");
  const [timeError, setTimeError] = useState("");
  const [openingDocumentId, setOpeningDocumentId] = useState<string | null>(null);
  const canEditCurrentTask = task ? canEditAssignedTaskFields(task, permissionContext) : false;
  const canDeleteCurrentTask = canDeleteTasks(permissionContext);

  const normalizedCreatedById = normalizePossibleUserId(task?.createdById);
  const normalizedAssignedToId = normalizePossibleUserId(task?.assignedToId);
  const normalizedCurrentUserId = normalizePossibleUserId(currentUserId);
  const isPersonalTask = task
    ? normalizedCreatedById === normalizedCurrentUserId &&
      (normalizedAssignedToId === normalizedCurrentUserId || !normalizedAssignedToId)
    : false;

  const resolveHistoryActor = (value?: string) => {
    const normalizedValue = normalizePossibleUserId(value);
    const createdById = normalizePossibleUserId(task?.createdById);
    const assignedToId = normalizePossibleUserId(task?.assignedToId);

    if (normalizedValue && createdById && normalizedValue === createdById) {
      return task?.createdByName || task?.creatorEmail || task?.assignedTo || "System";
    }

    if (normalizedValue && assignedToId && normalizedValue === assignedToId) {
      return task?.assignedTo || task?.assigneeEmail || "System";
    }

    return getReadablePersonLabel(value, task?.createdByName || task?.assignedTo || task?.creatorEmail || "System");
  };

  const creatorFallback =
    resolveHistoryActor(task?.statusHistory?.[0]?.changedBy) ||
    getReadablePersonLabel(task?.assignedTo, "") ||
    (task?.creatorEmail ? task.creatorEmail.split("@")[0] : "") ||
    "System";
  const createdByDisplayName = getReadablePersonLabel(task?.createdByName, creatorFallback);
  const createdByMeta =
    task?.creatorEmail ||
    (createdByDisplayName !== task?.assignedTo ? "Task owner" : `${getInitials(task?.assignedTo)} member`);
  const quickAddOptions = useMemo(() => ([15, 30, 60] as const), []);
  const totalTimeSpent = task ? (task.totalTime && task.totalTime > 0 ? task.totalTime : task.completedIn) : undefined;
  const canTrackTime = task
    ? canTrackTaskTime(task, { currentUserId, currentUserRole, permissions })
    : false;
  const linkedContact = useMemo(() => getStoredTaskContactLink(task?.id), [task?.id]);
  const firstContactId = task?.contactIds?.[0] ?? null;
  const { data: apiContact } = useGetContactByIdForTaskQuery(
    !linkedContact && firstContactId ? firstContactId : null,
  );
  const resolvedContact = linkedContact ?? (
    apiContact
      ? {
          contactId: apiContact.id,
          contactName: (apiContact as any).name ?? (apiContact as any).contact_name ?? "Contact",
          contactType: ((apiContact as any).contact_type ?? "organization") as "organization" | "orgnization" | "my_contact",
        }
      : null
  );
  const visibleTaskDocuments = useMemo(() => {
    const map = new Map<string, AppDocument>();
    
    // Add fallback documents first (from task.files)
    fallbackDocuments.forEach((doc) => {
      if (doc && doc.id) {
        map.set(doc.id, doc);
      }
    });
    
    // Add/overwrite with visibleTaskDocuments (from taskDocuments list query)
    taskDocuments.forEach((doc) => {
      if (doc && doc.id && doc.task_id === task?.id) {
        map.set(doc.id, doc);
      }
    });
    
    return Array.from(map.values());
  }, [taskDocuments, fallbackDocuments, task?.id]);

  const handleAddTime = (minutes: number) => {
    if (!task) return;
    if (!Number.isFinite(minutes) || minutes <= 0) {
      setTimeError("Enter a valid number of minutes.");
      return;
    }

    setTimeError("");
    trackTimeMutation.mutate(
      { id: task.id, timeSpent: Math.round(minutes * 60) },
      {
        onSuccess: () => {
          setTimeMinutes("");
        },
      },
    );
  };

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

  return (
    <div className="min-h-full space-y-4 pb-4 md:pb-6">
      <div className="w-full space-y-4">
        <div className="card rounded-2xl border border-neutral-200/90 p-4 shadow-[0_16px_40px_rgba(15,23,42,0.08)] dark:border-neutral-dark-300">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 space-y-3">
              <Button
                type="button"
                variant="secondary"
                className="h-10 rounded-lg px-3 text-[13px]"
                onClick={() => navigate("/tasks")}
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Tasks
              </Button>
              {isLoading || !task ? (
                <div className="space-y-3">
                  <div className="h-8 w-56 rounded-lg bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
                  <div className="h-4 w-40 rounded-lg bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950">{task.title}</h1>
                    <span className={taskPriorityBadgeStyles[task.priority]}>{formatTaskPriority(task.priority)}</span>
                    <span className={taskStatusBadgeStyles[task.status]}>{formatTaskStatus(task.status)}</span>
                  </div>
                  <p className="text-sm font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-dark-700">
                    {task.projectName || "General Task"}
                  </p>
                  <p className="max-w-3xl text-sm leading-6 text-neutral-600 dark:text-neutral-dark-700">
                    Review ownership, schedule, documents, and activity from one place. This layout is ready to grow with related context such as linked contact details later.
                  </p>
                </div>
              )}
            </div>

            {(canEditCurrentTask || canDeleteCurrentTask) && task ? (
              <div className="flex flex-wrap items-center gap-2">
                {canEditCurrentTask ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-10 rounded-lg px-3 text-[13px]"
                    onClick={() => dispatch(openTaskEdit(task.id))}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Button>
                ) : null}
                {canDeleteCurrentTask ? (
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
            ) : null}
          </div>
        </div>

        {isLoading || !task ? (
          <div className="grid gap-4 lg:grid-cols-[1.45fr_0.95fr]">
            <div className="space-y-4">
              <div className="card rounded-2xl p-5">
                <div className="h-5 w-32 rounded-lg bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
                <div className="mt-4 h-28 w-full rounded-xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="card h-32 rounded-2xl p-5" />
                <div className="card h-32 rounded-2xl p-5" />
              </div>
            </div>
            <div className="space-y-4">
              <div className="card h-64 rounded-2xl p-5" />
              <div className="card h-56 rounded-2xl p-5" />
            </div>
          </div>
        ) : (
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.95fr)]">
            <div className="space-y-4">
              <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-dark-300">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  <ClipboardList className="h-4.5 w-4.5 opacity-70" />
                  Task Overview
                </div>
                <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-neutral-500 dark:text-neutral-dark-700">
                    Description
                  </p>
                  <div className="mt-2 max-h-[280px] overflow-y-auto pr-1">
                    <p className="whitespace-pre-wrap text-sm leading-6 text-neutral-700 dark:text-neutral-dark-900">
                      {task.description || "No detailed description provided for this task."}
                    </p>
                  </div>
                </div>
              </section>

              <section className="grid gap-4 md:grid-cols-2">
                {/* <DetailCard
                  icon={<UserRound className="h-5 w-5" />}
                  label="Assigned To"
                  value={task.assignedTo || "Unassigned"}
                  subValue={task.assigneeEmail || `${getInitials(task.assignedTo)} member`}
                  actionLabel={task.assignedToId ? "Open user details" : undefined}
                  onClick={task.assignedToId ? () => navigate(`/profile?userId=${task.assignedToId}`) : undefined}
                />
                <DetailCard
                  icon={<FolderKanban className="h-5 w-5" />}
                  label="Created By"
                  value={createdByDisplayName}
                  subValue={createdByMeta}
                /> */}
                {resolvedContact ? (
                  <DetailCard
                    icon={<UserRound className="h-5 w-5" />}
                    label="Contact"
                    value={resolvedContact.contactName}
                    actionLabel="Open contact details"
                    onClick={() =>
                      navigate(`/contacts/${resolvedContact.contactId}?contact_type=${resolvedContact.contactType}`)
                    }
                  />
                ) : null}
                <DetailCard
                  icon={<CalendarDays className="h-5 w-5" />}
                  label="Start Date"
                  value={formatReadableDate(task.startDate || task.createdAt)}
                />
                <DetailCard
                  icon={<CalendarDays className="h-5 w-5" />}
                  label="End Date"
                  value={formatReadableDate(task.endDate)}
                />
                <DetailCard
                  icon={<CalendarDays className="h-5 w-5" />}
                  label="Created At"
                  value={formatReadableDate(task.createdAt)}
                />
                <DetailCard
                  icon={<CalendarDays className="h-5 w-5" />}
                  label="Last Update"
                  value={formatReadableDate(task.updatedAt)}
                />

                <DetailCard
                  icon={<CalendarDays className="h-5 w-5" />}
                  label="Due Date"
                  value={formatReadableDate(task.dueDate)}
                />
                <DetailCard
                  icon={<Clock3 className="h-5 w-5" />}
                  label="Estimated Time"
                  value={task.estimatedTime ? `${task.estimatedTime}h` : "-"}
                />
                <DetailCard
                  icon={<CheckCircle2 className="h-5 w-5" />}
                  label="Total Time Spent"
                  value={formatTaskDuration(totalTimeSpent)}
                  subValue={
                    task.totalTime && task.totalTime > 0
                      ? "Tracked work log"
                      : task.completedIn
                        ? "Completion duration"
                        : "No time tracked yet"
                  }
                  accent
                  className="md:col-span-2"
                />
              </section>

              <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-dark-300">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  <Paperclip className="h-4.5 w-4.5 opacity-70" />
                  Documents
                </div>
                <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
                  Supporting files linked with this task.
                </p>

                {documentsLoading || (task?.files && task.files.length > 0 && fallbackLoading) ? (
                  <div className="mt-4 rounded-xl border border-dashed border-neutral-200 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-dark-300 dark:text-neutral-dark-700">
                    Loading documents...
                  </div>
                ) : visibleTaskDocuments.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-neutral-200 px-4 py-8 text-center dark:border-neutral-dark-300">
                    <FileText className="mx-auto h-8 w-8 text-neutral-300 dark:text-neutral-dark-700" />
                    <p className="mt-3 text-sm font-medium text-neutral-700 dark:text-neutral-dark-900">No documents attached</p>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-dark-700">Upload files from the task form and they will appear here.</p>
                  </div>
                ) : (
                  <div className="mt-4 max-h-[300px] space-y-3 overflow-y-auto pr-1">
                    {visibleTaskDocuments.map((document) => (
                      <div
                        key={document.id}
                        className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80"
                      >
                        <div className="flex items-start gap-3">
                          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 dark:bg-neutral-dark-100">
                            <FileText className="h-4.5 w-4.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{document.file_name}</p>
                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-500 dark:text-neutral-dark-700">
                              <span>{formatReadableDateTime(document.uploaded_at)}</span>
                              {formatDocumentSize(document.file_size) ? <span>{formatDocumentSize(document.file_size)}</span> : null}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                            onClick={() => void handleOpenDocument(document.id)}
                            disabled={openingDocumentId === document.id}
                          >
                            {openingDocumentId === document.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <ExternalLink className="h-3.5 w-3.5" />
                            )}
                            View
                          </button>
                          <button
                            type="button"
                            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                            onClick={() => downloadDocumentMutation.mutate(document.id)}
                            disabled={downloadDocumentMutation.isPending}
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </button>
                          {permissions && (permissions.includes("documents:delete") || permissions.includes("*")) && (
                            <button
                              type="button"
                              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-800 dark:bg-red-950/20 dark:text-red-300 dark:hover:bg-red-950/30"
                              onClick={() => setDocumentToDelete(document.id)}
                              disabled={deleteDocumentMutation.isPending}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Cancel Document
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {!isPersonalTask && task && (
                <section className="card rounded-2xl border border-neutral-200/90 overflow-hidden dark:border-neutral-dark-300 flex flex-col min-h-[400px] max-h-[600px]">
                  <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-dark-300 shrink-0">
                    <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                      <ClipboardList className="h-4.5 w-4.5 opacity-70" />
                      Comments & Discussion
                    </div>
                    <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
                      Collaborate and discuss task progress.
                    </p>
                  </div>
                  <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
                    <TaskCommentsWrapper taskId={task.id} />
                  </div>
                </section>
              )}
            </div>

            <div className="space-y-4 xl:sticky xl:top-4">
              <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-dark-300">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                  <DetailCard
                    icon={<UserRound className="h-5 w-5" />}
                    label="Assigned To"
                    value={task.assignedTo || "Unassigned"}
                    valueClassName="text-brand-600 dark:text-brand-400"
                    subValue={task.assigneeEmail || `${getInitials(task.assignedTo)} member`}
                    actionLabel={task.assignedToId ? "Open user details" : undefined}
                    onClick={task.assignedToId ? () => navigate(`/profile?userId=${task.assignedToId}`) : undefined}
                  />
                  <DetailCard
                    icon={<FolderKanban className="h-5 w-5" />}
                    label="Created By"
                    value={createdByDisplayName}
                    valueClassName="text-brand-600 dark:text-brand-400"
                    subValue={createdByMeta}
                    actionLabel={task.createdById ? "Open user details" : undefined}
                    onClick={task.createdById ? () => navigate(`/profile?userId=${task.createdById}`) : undefined}
                  />
                  {resolvedContact ? (
                    <DetailCard
                      icon={<UserRound className="h-5 w-5" />}
                      label="Contact"
                      value={resolvedContact.contactName}
                      actionLabel="Open contact details"
                      onClick={() =>
                        navigate(`/contacts/${resolvedContact.contactId}?contact_type=${resolvedContact.contactType}`)
                      }
                    />
                  ) : null}
                </div>
              </section>

              {canTrackTime ? (
                <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-dark-300">
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    <Clock3 className="h-4.5 w-4.5 opacity-70" />
                    Track Time
                  </div>
                  <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
                    Add minutes spent on this task.
                  </p>
                  <div className="mt-4 grid gap-2">
                    <Input
                      type="number"
                      min={1}
                      value={timeMinutes}
                      onChange={(event) => setTimeMinutes(event.target.value)}
                      placeholder="Enter minutes (e.g., 30)"
                      className="h-11 rounded-xl text-[13px]"
                      errors={timeError ? { message: timeError } : undefined}
                    />
                    <Button
                      type="button"
                      variant="primary"
                      className="btn-primary h-11 rounded-lg px-4 text-[13px] text-white"
                      disabled={trackTimeMutation.isPending}
                      loading={trackTimeMutation.isPending}
                      onClick={() => handleAddTime(Number(timeMinutes))}
                    >
                      Add Time
                    </Button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {quickAddOptions.map((minutes) => (
                      <button
                        key={minutes}
                        type="button"
                        className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[13px] font-semibold text-neutral-600 transition-colors hover:border-neutral-300 hover:bg-neutral-100 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-300"
                        onClick={() => handleAddTime(minutes)}
                        disabled={trackTimeMutation.isPending}
                      >
                        +{minutes} min
                      </button>
                    ))}
                  </div>
                </section>
              ) : null}

              <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-dark-300">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  <Clock3 className="h-4.5 w-4.5 opacity-70"/>
                  Status History
                </div>
                <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
                  Full status movement timeline for this task.
                </p>
                <div className="mt-4 rounded-2xl border border-neutral-200 bg-neutral-50/60 p-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/50">
                  <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                    <div className="grid grid-cols-[0.95fr_1fr] gap-3 border-b border-neutral-200 bg-neutral-50 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-neutral-500 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-700">
                      <div>Status</div>
                      <div>Changed By</div>
                    </div>
                    <div className="max-h-[300px] space-y-3 overflow-y-auto divide-y divide-neutral-200 bg-white pr-1 dark:divide-neutral-dark-300 dark:bg-neutral-dark-100">
                    {(taskHistory.length > 0
                      ? taskHistory
                      : [{ status: task.status, changedAt: task.createdAt, changedBy: "System", reason: undefined }]
                    ).map((entry, index) => (
                      <div
                        key={`${entry.status}-${entry.changedAt}-${index}`}
                        className="px-4 py-3.5 transition-colors hover:bg-neutral-50/80 dark:hover:bg-neutral-dark-200/70"
                      >
                        <div className="grid grid-cols-[0.95fr_1fr] gap-3 text-[12px] text-neutral-700 dark:text-neutral-dark-900">
                          <div>
                            <span className={taskStatusBadgeStyles[entry.status]}>{formatTaskStatus(entry.status)}</span>
                          </div>
                          <div className="font-medium break-words">{resolveHistoryActor(entry.changedBy)}</div>
                        </div>
                        <p className="mt-2 text-[12px] text-neutral-500 dark:text-neutral-dark-700">{formatReadableDateTime(entry.changedAt)}</p>
                        {entry.reason ? (
                          <div className="mt-2 rounded-md bg-white p-2 text-[12px] leading-relaxed text-neutral-600 shadow-sm ring-1 ring-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-neutral-dark-300">
                            <strong>Reason:</strong> {entry.reason}
                          </div>
                        ) : null}
                      </div>
                    ))}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
      <ConfirmationDialog
        open={deleteOpen}
        onClose={() => {
          if (!deleteTaskMutation.isPending) {
            setDeleteOpen(false);
          }
        }}
        onConfirm={() => {
          if (!task?.id) return;
          deleteTaskMutation.mutate(task.id, {
            onSuccess: () => {
              setDeleteOpen(false);
              navigate("/tasks");
            },
          });
        }}
        title="Delete task?"
        message="This will permanently delete the task record."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteTaskMutation.isPending}
      />
      <ConfirmationDialog
        open={Boolean(documentToDelete)}
        onClose={() => {
          if (!deleteDocumentMutation.isPending) {
            setDocumentToDelete(null);
          }
        }}
        onConfirm={() => {
          if (!documentToDelete) return;
          deleteDocumentMutation.mutate(documentToDelete, {
            onSuccess: () => {
              setDocumentToDelete(null);
            },
          });
        }}
        title="Delete document?"
        message="This will permanently delete the uploaded document."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteDocumentMutation.isPending}
      />
      <TaskCreateDrawer />
    </div>
  );
}
