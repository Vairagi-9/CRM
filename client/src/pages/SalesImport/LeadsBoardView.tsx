import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CalendarDays,
  CalendarRange,
  FileText,
  GripVertical,
  Loader2,
  Mail,
  Phone,
  Target,
} from "lucide-react";
import Button from "@/components/common/Button";
import FileUpload from "@/components/common/FileUpload";
import Modal from "@/components/common/Modal";
import appToast from "@/components/common/toast";
import {
  useCreateContactFollowUpMutation,
  type FollowUpStatus,
  type FollowUpType,
} from "@/services/operations/contactAPI";
import { uploadDocumentFile } from "@/services/operations/documentAPI";
import { getErrorMessageAsync } from "@/services/api";
import {
  useInfiniteLeadsQuery,
  type LeadItem,
  type LeadsFilters,
} from "@/services/operations/salesImport/api";

type StatusColumnStyle = {
  borderClassName: string;
  bodyClassName: string;
  headerClassName: string;
  iconClassName: string;
  badgeClassName: string;
  footerClassName: string;
  dropAllowedClassName: string;
};

type LeadStatusColumn = {
  key: FollowUpStatus;
  label: string;
};

interface LeadsBoardViewProps {
  search?: string;
  filters?: Omit<LeadsFilters, "page" | "limit" | "search" | "status">;
  onOpenFollowUp: (lead: LeadItem) => void;
}

interface LeadStatusChangeModalProps {
  lead: LeadItem | null;
  targetStatus: FollowUpStatus | null;
  open: boolean;
  onClose: () => void;
}

interface LeadBoardColumnProps {
  column: LeadStatusColumn;
  styleConfig: StatusColumnStyle;
  search?: string;
  filters?: Omit<LeadsFilters, "page" | "limit" | "search" | "status">;
  draggedLead: LeadItem | null;
  activeDropStatus: FollowUpStatus | null;
  onDragStart: (lead: LeadItem) => void;
  onDragEnd: () => void;
  onStatusHover: (status: FollowUpStatus) => void;
  onDropLead: (status: FollowUpStatus) => void;
  onOpenFollowUp: (lead: LeadItem) => void;
  isUpdatingStatus: boolean;
}

const LEAD_STATUS_COLUMNS: LeadStatusColumn[] = [
  { key: "new", label: "New" },
  { key: "tellicalling", label: "Tellicalling" },
  { key: "follow_up", label: "Follow Up" },
  { key: "technical_offer", label: "Technical Offer" },
  { key: "commercial_offer", label: "Commercial Offer" },
  { key: "negotiation", label: "Negotiation" },
  { key: "converted", label: "Converted" },
  { key: "cancelled", label: "Cancelled" },
  { key: "hold", label: "Hold" },
];

const FOLLOW_UP_TYPE_OPTIONS: Array<{ value: FollowUpType; label: string }> = [
  { value: "call", label: "Call" },
  { value: "meeting", label: "Meeting" },
  { value: "email", label: "Email" },
  { value: "task", label: "Task" },
  { value: "chat", label: "Chat" },
  { value: "others", label: "Others" },
];

const DOCUMENT_REQUIRED_STATUSES = new Set<FollowUpStatus>([
  "follow_up",
  "technical_offer",
  "commercial_offer",
  "converted",
]);

const BOARD_AUTO_SCROLL_EDGE_OFFSET = 120;
const BOARD_AUTO_SCROLL_MAX_STEP = 24;

const columnStyles: StatusColumnStyle[] = [
  {
    borderClassName: "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950",
    bodyClassName: "bg-neutral-50/80 dark:bg-neutral-900/80",
    headerClassName: "bg-white dark:bg-neutral-950",
    iconClassName: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
    badgeClassName: "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200",
    footerClassName: "bg-white dark:bg-neutral-950",
    dropAllowedClassName: "ring-2 ring-brand-400/40 dark:ring-brand-500/40",
  },
  {
    borderClassName: "border-sky-200 bg-sky-50/60 dark:border-sky-900/50 dark:bg-sky-950/20",
    bodyClassName: "bg-sky-50/70 dark:bg-sky-950/10",
    headerClassName: "bg-sky-50/80 dark:bg-sky-950/20",
    iconClassName: "bg-white text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
    badgeClassName: "border-sky-200 bg-white text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300",
    footerClassName: "bg-sky-50/80 dark:bg-sky-950/20",
    dropAllowedClassName: "ring-2 ring-sky-400/40 dark:ring-sky-500/40",
  },
  {
    borderClassName: "border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20",
    bodyClassName: "bg-amber-50/70 dark:bg-amber-950/10",
    headerClassName: "bg-amber-50/80 dark:bg-amber-950/20",
    iconClassName: "bg-white text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
    badgeClassName: "border-amber-200 bg-white text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300",
    footerClassName: "bg-amber-50/80 dark:bg-amber-950/20",
    dropAllowedClassName: "ring-2 ring-amber-400/40 dark:ring-amber-500/40",
  },
  {
    borderClassName: "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20",
    bodyClassName: "bg-emerald-50/70 dark:bg-emerald-950/10",
    headerClassName: "bg-emerald-50/80 dark:bg-emerald-950/20",
    iconClassName: "bg-white text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    badgeClassName: "border-emerald-200 bg-white text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300",
    footerClassName: "bg-emerald-50/80 dark:bg-emerald-950/20",
    dropAllowedClassName: "ring-2 ring-emerald-400/40 dark:ring-emerald-500/40",
  },
  {
    borderClassName: "border-violet-200 bg-violet-50/60 dark:border-violet-900/50 dark:bg-violet-950/20",
    bodyClassName: "bg-violet-50/70 dark:bg-violet-950/10",
    headerClassName: "bg-violet-50/80 dark:bg-violet-950/20",
    iconClassName: "bg-white text-violet-700 dark:bg-violet-950/40 dark:text-violet-300",
    badgeClassName: "border-violet-200 bg-white text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-300",
    footerClassName: "bg-violet-50/80 dark:bg-violet-950/20",
    dropAllowedClassName: "ring-2 ring-violet-400/40 dark:ring-violet-500/40",
  },
];

const formatStatusLabel = (value: string) =>
  value.replace(/_/g, " ").replace(/\b\w/g, (part) => part.toUpperCase());

const formatDate = (value?: string | null) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toIsoOrUndefined = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
};

const getColumnStyle = (index: number) => columnStyles[index % columnStyles.length];

function LeadBoardCard({
  lead,
  canDrag,
  isDragging,
  onDragStart,
  onDragEnd,
  onOpenFollowUp,
}: {
  lead: LeadItem;
  canDrag: boolean;
  isDragging: boolean;
  onDragStart: (lead: LeadItem) => void;
  onDragEnd: () => void;
  onOpenFollowUp: (lead: LeadItem) => void;
}) {
  const createdAt = formatDate(lead.created_at);
  const primaryEmail = lead.email?.[0] ?? null;
  const primaryPhone = lead.phone_no?.[0] ?? null;

  return (
    <article
      draggable={canDrag}
      onDragStart={(event) => {
        if (!canDrag) return;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", lead.id);
        onDragStart(lead);
      }}
      onDragEnd={onDragEnd}
      className={`rounded-2xl border border-neutral-200 bg-white shadow-sm transition dark:border-neutral-800 dark:bg-neutral-950 ${
        canDrag ? "cursor-grab active:cursor-grabbing hover:shadow-md" : ""
      } ${isDragging ? "opacity-60" : ""}`}
    >
      <Link
        to={`/leads/${lead.id}`}
        draggable={false}
        className="block p-4"
        onClick={(e) => { if (isDragging) e.preventDefault(); }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {lead.contact_name || "Unnamed lead"}
            </h3>
            <p className="mt-1 truncate text-xs text-neutral-500 dark:text-neutral-400">
              {lead.designation || "No designation"}
            </p>
          </div>

          {canDrag ? (
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-500">
              <GripVertical size={14} />
            </span>
          ) : null}
        </div>

        <div className="mt-3 space-y-2 text-xs text-neutral-600 dark:text-neutral-400">
          <div className="flex items-center gap-2">
            <Building2 size={13} />
            <span className="truncate">{lead.company_name || "No company"}</span>
          </div>

          {primaryEmail ? (
            <div className="flex items-center gap-2">
              <Mail size={13} />
              <span className="truncate">{primaryEmail}</span>
            </div>
          ) : null}

          {primaryPhone ? (
            <div className="flex items-center gap-2">
              <Phone size={13} />
              <span className="truncate">{primaryPhone}</span>
            </div>
          ) : null}

          {createdAt ? (
            <div className="flex items-center gap-2">
              <CalendarDays size={13} />
              <span>{createdAt}</span>
            </div>
          ) : null}
        </div>
      </Link>

      <div className="flex items-center justify-between border-t border-neutral-100 px-4 pb-3 pt-3 dark:border-neutral-800">
        <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
          {formatStatusLabel(lead.status || "new")}
        </span>

        <button
          type="button"
          onClick={() => onOpenFollowUp(lead)}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-700 transition hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-950/30"
        >
          <CalendarRange size={13} />
          Follow up
        </button>
      </div>
    </article>
  );
}

function LeadStatusChangeModal({
  lead,
  targetStatus,
  open,
  onClose,
}: LeadStatusChangeModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [followUpType, setFollowUpType] = useState<FollowUpType | "">("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [closingDate, setClosingDate] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const { mutateAsync: saveFollowUp, isPending } = useCreateContactFollowUpMutation();

  useEffect(() => {
    if (!open) return;
    setTitle("");
    setDescription("");
    setFollowUpType("");
    setFollowUpDate("");
    setNextFollowUpDate("");
    setClosingDate("");
    setFiles([]);
    setIsUploading(false);
  }, [open, lead?.id, targetStatus]);

  if (!open || !lead || !targetStatus) {
    return null;
  }

  const requiresDocument = DOCUMENT_REQUIRED_STATUSES.has(targetStatus);
  const isBusy = isPending || isUploading;

  const handleSubmit = async () => {
    if (targetStatus === "hold" && !description.trim()) {
      appToast.error("Description is required when status is hold");
      return;
    }

    let uploadedDocumentIds: string[] = [];

    if (files.length > 0) {
      setIsUploading(true);
      try {
        const uploadedDocuments = await Promise.all(
          files.map((file) =>
            uploadDocumentFile({
              file,
              usage: "default",
            }),
          ),
        );
        uploadedDocumentIds = uploadedDocuments.map((document) => document.id);
      } catch (error) {
        appToast.error(await getErrorMessageAsync(error));
        setIsUploading(false);
        return;
      }
      setIsUploading(false);
    }

    try {
      await saveFollowUp({
        contactId: lead.id,
        contact_type: "lead",
        status: targetStatus,
        ...(followUpType ? { follow_up_type: followUpType } : {}),
        ...(title.trim() ? { title: title.trim() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(uploadedDocumentIds.length > 0 ? { files: uploadedDocumentIds } : {}),
        ...(toIsoOrUndefined(followUpDate)
          ? { follow_up_date: toIsoOrUndefined(followUpDate) }
          : {}),
        ...(toIsoOrUndefined(nextFollowUpDate)
          ? { next_follow_up_date: toIsoOrUndefined(nextFollowUpDate) }
          : {}),
        ...(toIsoOrUndefined(closingDate)
          ? { closing_date: toIsoOrUndefined(closingDate) }
          : {}),
      });
      onClose();
    } catch {
      // The mutation already shows the error toast.
    }
  };

  return (
    <Modal isOpen={open} onClose={() => !isBusy && onClose()} className="w-full max-w-2xl px-4">
      <div className="rounded-3xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-950">
        <div className="border-b border-neutral-200 px-6 py-5 dark:border-neutral-800">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
                Status Change
              </p>
              <h2 className="mt-1 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Move {lead.contact_name || "lead"} to {formatStatusLabel(targetStatus)}
              </h2>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                Add follow-up details before we save the new lead status.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
              {formatStatusLabel(targetStatus)}
            </span>
          </div>
        </div>

        <div className="grid gap-4 px-6 py-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Title
            </label>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Add a short note for this update"
              className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Follow Up Type
            </label>
            <select
              value={followUpType}
              onChange={(event) => setFollowUpType(event.target.value as FollowUpType | "")}
              className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            >
              <option value="">Keep existing</option>
              {FOLLOW_UP_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Follow Up Date
            </label>
            <input
              type="datetime-local"
              value={followUpDate}
              onChange={(event) => setFollowUpDate(event.target.value)}
              className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Next Follow Up Date
            </label>
            <input
              type="datetime-local"
              value={nextFollowUpDate}
              onChange={(event) => setNextFollowUpDate(event.target.value)}
              className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Closing Date
            </label>
            <input
              type="datetime-local"
              value={closingDate}
              onChange={(event) => setClosingDate(event.target.value)}
              className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={
                targetStatus === "hold"
                  ? "Description is required for hold status"
                  : "Add any context for this status move"
              }
              className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </div>

          <div className="md:col-span-2">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
              <FileText size={15} />
              <span>Documents</span>
            </div>
            <FileUpload
              multiple
              value={files}
              onChange={setFiles}
              accept={{
                "application/pdf": [".pdf"],
                "image/*": [".png", ".jpg", ".jpeg", ".webp"],
                "application/msword": [".doc"],
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
                "application/vnd.ms-excel": [".xls"],
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
              }}
            />
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              {requiresDocument
                ? "This status may require a document. Upload one here if needed, otherwise existing linked documents stay unchanged."
                : "Uploading a file is optional. If you skip it, existing linked documents stay unchanged."}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-neutral-200 px-6 py-4 dark:border-neutral-800">
          <Button variant="secondary" onClick={onClose} disabled={isBusy}>
            Cancel
          </Button>
          <Button loading={isBusy} onClick={() => void handleSubmit()}>
            Save Status
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function LeadBoardColumn({
  column,
  styleConfig,
  search,
  filters,
  draggedLead,
  activeDropStatus,
  onDragStart,
  onDragEnd,
  onStatusHover,
  onDropLead,
  onOpenFollowUp,
  isUpdatingStatus,
}: LeadBoardColumnProps) {
  const {
    data,
    isLoading,
    isError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteLeadsQuery(
    {
      ...filters,
      search,
      status: column.key,
    },
    10,
  );

  const leads = useMemo(
    () => data?.pages.flatMap((page) => page.items ?? []) ?? [],
    [data],
  );

  const totalLeads = data?.pages[0]?.pagination?.total ?? leads.length;
  const isActiveDropTarget = activeDropStatus === column.key;

  return (
    <section
      className={`flex h-full min-h-0 w-[320px] shrink-0 flex-col overflow-hidden rounded-[24px] border shadow-sm transition ${styleConfig.borderClassName} ${
        isActiveDropTarget ? styleConfig.dropAllowedClassName : ""
      }`}
      onDragOver={(event) => {
        if (!draggedLead) return;
        event.preventDefault();
        onStatusHover(column.key);
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDropLead(column.key);
      }}
    >
      <header className={`border-b border-inherit px-4 py-3 ${styleConfig.headerClassName}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${styleConfig.iconClassName}`}
            >
              <Target size={16} />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {column.label}
              </h2>
              {draggedLead && isActiveDropTarget ? (
                <p className="mt-0.5 text-[11px] font-medium text-brand-700 dark:text-brand-300">
                  Drop to update lead status
                </p>
              ) : null}
            </div>
          </div>

          <span
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${styleConfig.badgeClassName}`}
          >
            {totalLeads}
          </span>
        </div>
      </header>

      <div
        data-lead-status-scroll
        className={`min-h-0 flex-1 overflow-y-auto p-3 ${styleConfig.bodyClassName}`}
        onDragEnter={() => {
          if (draggedLead) {
            onStatusHover(column.key);
          }
        }}
        onScroll={(event) => {
          const element = event.currentTarget;
          const nearBottom =
            element.scrollTop + element.clientHeight >= element.scrollHeight - 220;

          if (nearBottom && hasNextPage && !isFetchingNextPage) {
            void fetchNextPage();
          }
        }}
      >
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-neutral-400 dark:text-neutral-500" />
          </div>
        ) : isError ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-rose-200 bg-white/90 px-4 text-center dark:border-rose-900/50 dark:bg-neutral-950/90">
            <p className="text-sm font-medium text-rose-600 dark:text-rose-300">
              Failed to load leads
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Try again
            </button>
          </div>
        ) : leads.length === 0 ? (
          <div className="flex h-full min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-white/90 px-4 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-400">
            No leads in {column.label.toLowerCase()}
          </div>
        ) : (
          <div className="space-y-3">
            {leads.map((lead) => (
              <LeadBoardCard
                key={lead.id}
                lead={lead}
                canDrag={!isUpdatingStatus}
                isDragging={draggedLead?.id === lead.id}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
                onOpenFollowUp={onOpenFollowUp}
              />
            ))}

            {isFetchingNextPage ? (
              <div className="rounded-2xl border border-dashed border-neutral-200 bg-white/90 px-3 py-2 text-center text-xs font-medium text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-400">
                Loading more leads...
              </div>
            ) : hasNextPage ? (
              <div className="rounded-2xl border border-dashed border-neutral-200 bg-white/90 px-3 py-2 text-center text-xs font-medium text-neutral-400 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-500">
                Scroll to load more
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* <footer className={`border-t border-inherit px-4 py-4 ${styleConfig.footerClassName}`}>
        <div className="flex items-center justify-between gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-200">
          <div className="flex items-center gap-2">
            <CircleDot size={14} />
            <span>{column.label}</span>
          </div>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {leads.length}/{totalLeads}
          </span>
        </div>
      </footer> */}
    </section>
  );
}

export default function LeadsBoardView({
  search,
  filters,
  onOpenFollowUp,
}: LeadsBoardViewProps) {
  const [draggedLead, setDraggedLead] = useState<LeadItem | null>(null);
  const [activeDropStatus, setActiveDropStatus] = useState<FollowUpStatus | null>(null);
  const [statusChangeLead, setStatusChangeLead] = useState<LeadItem | null>(null);
  const [statusChangeTarget, setStatusChangeTarget] = useState<FollowUpStatus | null>(null);
  const boardContainerRef = useRef<HTMLDivElement | null>(null);
  const autoScrollFrameRef = useRef<number | null>(null);
  const autoScrollStepRef = useRef(0);

  const stopBoardAutoScroll = useCallback(() => {
    autoScrollStepRef.current = 0;

    if (autoScrollFrameRef.current !== null) {
      window.cancelAnimationFrame(autoScrollFrameRef.current);
      autoScrollFrameRef.current = null;
    }
  }, []);

  const runBoardAutoScroll = useCallback(function runBoardAutoScroll() {
    const container = boardContainerRef.current;

    if (!container || autoScrollStepRef.current === 0) {
      autoScrollFrameRef.current = null;
      return;
    }

    const maxScrollLeft = container.scrollWidth - container.clientWidth;
    const nextScrollLeft = Math.min(
      maxScrollLeft,
      Math.max(0, container.scrollLeft + autoScrollStepRef.current),
    );

    container.scrollLeft = nextScrollLeft;

    if (nextScrollLeft === 0 || nextScrollLeft === maxScrollLeft) {
      autoScrollStepRef.current = 0;
      autoScrollFrameRef.current = null;
      return;
    }

    autoScrollFrameRef.current = window.requestAnimationFrame(runBoardAutoScroll);
  }, []);

  const syncBoardAutoScroll = useCallback(
    (clientX: number) => {
      const container = boardContainerRef.current;

      if (!container) {
        stopBoardAutoScroll();
        return;
      }

      const rect = container.getBoundingClientRect();
      const distanceFromLeft = clientX - rect.left;
      const distanceFromRight = rect.right - clientX;
      let nextStep = 0;

      if (distanceFromLeft > 0 && distanceFromLeft < BOARD_AUTO_SCROLL_EDGE_OFFSET) {
        const intensity =
          (BOARD_AUTO_SCROLL_EDGE_OFFSET - distanceFromLeft) /
          BOARD_AUTO_SCROLL_EDGE_OFFSET;
        nextStep = -Math.ceil(intensity * BOARD_AUTO_SCROLL_MAX_STEP);
      } else if (
        distanceFromRight > 0 &&
        distanceFromRight < BOARD_AUTO_SCROLL_EDGE_OFFSET
      ) {
        const intensity =
          (BOARD_AUTO_SCROLL_EDGE_OFFSET - distanceFromRight) /
          BOARD_AUTO_SCROLL_EDGE_OFFSET;
        nextStep = Math.ceil(intensity * BOARD_AUTO_SCROLL_MAX_STEP);
      }

      autoScrollStepRef.current = nextStep;

      if (nextStep === 0) {
        if (autoScrollFrameRef.current !== null) {
          window.cancelAnimationFrame(autoScrollFrameRef.current);
          autoScrollFrameRef.current = null;
        }
        return;
      }

      if (autoScrollFrameRef.current === null) {
        autoScrollFrameRef.current = window.requestAnimationFrame(runBoardAutoScroll);
      }
    },
    [runBoardAutoScroll, stopBoardAutoScroll],
  );

  useEffect(() => {
    if (!draggedLead) {
      stopBoardAutoScroll();
    }
  }, [draggedLead, stopBoardAutoScroll]);

  useEffect(() => {
    return () => {
      stopBoardAutoScroll();
    };
  }, [stopBoardAutoScroll]);

  const handleDropLead = (targetStatus: FollowUpStatus) => {
    stopBoardAutoScroll();

    if (!draggedLead) {
      return;
    }

    if ((draggedLead.status || "new") === targetStatus) {
      setDraggedLead(null);
      setActiveDropStatus(null);
      return;
    }

    setStatusChangeLead(draggedLead);
    setStatusChangeTarget(targetStatus);
    setDraggedLead(null);
    setActiveDropStatus(null);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={boardContainerRef}
        className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden"
        onDragOver={(event) => {
          if (!draggedLead) return;
          syncBoardAutoScroll(event.clientX);
        }}
        onDragEnd={() => {
          stopBoardAutoScroll();
          setDraggedLead(null);
          setActiveDropStatus(null);
        }}
        onDrop={() => {
          stopBoardAutoScroll();
        }}
        onWheel={(event) => {
          if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

          const statusScroller = (event.target as HTMLElement).closest(
            "[data-lead-status-scroll]",
          ) as HTMLElement | null;
          const canScrollStatusDown =
            statusScroller &&
            event.deltaY > 0 &&
            statusScroller.scrollTop + statusScroller.clientHeight <
              statusScroller.scrollHeight;
          const canScrollStatusUp =
            statusScroller && event.deltaY < 0 && statusScroller.scrollTop > 0;

          if (canScrollStatusDown || canScrollStatusUp) return;
          if (event.currentTarget.scrollWidth <= event.currentTarget.clientWidth) return;

          event.preventDefault();
          event.currentTarget.scrollLeft += event.deltaY;
        }}
      >
        <div className="flex h-full min-h-0 gap-4">
          {LEAD_STATUS_COLUMNS.map((column, index) => (
            <LeadBoardColumn
              key={column.key}
              column={column}
              styleConfig={getColumnStyle(index)}
              search={search}
              filters={filters}
              draggedLead={draggedLead}
              activeDropStatus={activeDropStatus}
              onDragStart={(lead) => {
                setDraggedLead(lead);
                setActiveDropStatus((lead.status as FollowUpStatus) || "new");
              }}
              onDragEnd={() => {
                stopBoardAutoScroll();
                setDraggedLead(null);
                setActiveDropStatus(null);
              }}
              onStatusHover={setActiveDropStatus}
              onDropLead={handleDropLead}
              onOpenFollowUp={onOpenFollowUp}
              isUpdatingStatus={Boolean(statusChangeLead)}
            />
          ))}
        </div>

        {draggedLead && activeDropStatus ? (
          <div className="mt-4 text-center text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Drop the lead into a new status column to update it.
          </div>
        ) : null}
      </div>

      <LeadStatusChangeModal
        open={Boolean(statusChangeLead && statusChangeTarget)}
        lead={statusChangeLead}
        targetStatus={statusChangeTarget}
        onClose={() => {
          setStatusChangeLead(null);
          setStatusChangeTarget(null);
        }}
      />
    </div>
  );
}
