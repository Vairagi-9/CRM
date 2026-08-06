import { type ReactNode, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Download,
  Eye,
  History,
  Info,
  Mail,
  MessageSquare,
  Plus,
  Tag,
  Target,
  UserPlus,
  UserRound,
} from "lucide-react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { type LeadItem, useLeadByIdQuery } from "@/services/operations/salesImport/api";
import { useGetUsersQuery } from "@/services/operations/userAPI";
import { useAppSelector } from "@/store/hooks";
import {
  useInfiniteContactFollowUpsQuery,
  type ContactFollowUp,
  type FollowUpStatus,
} from "@/services/operations/contactAPI";
import ContactFollowUpPanel from "@/components/core/contact/ContactFollowUpPanel";
import { useDownloadDocument, useListDocumentsQuery } from "@/services/operations/documentAPI";
import { api } from "@/services/api";
import AssignLeadPanel from "./AssignLeadPanel";
import FollowUpCommentsWrapper from "@/components/core/comments/FollowUpCommentsWrapper";

type LeadDetailState = {
  from?: string;
  lead?: LeadItem;
};

const formatDateTime = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const hasValue = (value: unknown): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
};

const formatLabel = (value: string | null | undefined): string => {
  if (!value) return "";
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const formatDisplayValue = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return value
      .map((item) => formatDisplayValue(item))
      .filter(Boolean)
      .join(", ");
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col border-b border-neutral-100 py-2 last:border-0 dark:border-neutral-dark-300">
    <span className="text-xs text-neutral-500 dark:text-neutral-dark-600">{label}</span>
    <span className="break-words text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">
      {value || "—"}
    </span>
  </div>
);

const Section = ({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}) => (
  <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
    <div className="mb-3 flex items-center gap-2 border-b border-neutral-200 pb-3 dark:border-neutral-dark-300">
      {icon ? <span className="text-neutral-500 dark:text-neutral-dark-600">{icon}</span> : null}
      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{title}</h3>
    </div>
    <div className="space-y-1">{children}</div>
  </div>
);

const DetailChip = ({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: "neutral" | "success";
}) => (
  <div
    className={`rounded-md border px-2.5 py-2 ${
      tone === "success"
        ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/20"
        : "border-neutral-200 bg-neutral-50 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/40"
    }`}
  >
    <p className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-dark-600">{label}</p>
    <p className="mt-1 text-xs font-medium text-neutral-900 dark:text-neutral-dark-950">{value}</p>
  </div>
);

const PRIORITY_BADGE: Record<string, string> = {
  new: "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-100 dark:text-emerald-100 dark:bg-emerald-700/20",
  low: "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-100 dark:text-emerald-100 dark:bg-emerald-700/20",
  medium: "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold text-amber-800 bg-amber-100 dark:text-amber-100 dark:bg-amber-700/20",
  high: "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold text-red-800 bg-red-100 dark:text-red-100 dark:bg-red-700/20",
};

const getPriorityLabel = (value: unknown) => {
  const normalized = String(value || "").toLowerCase();
  if (normalized === "high") return "High";
  if (normalized === "medium") return "Medium";
  return "Low";
};

const STATUS_COLORS: Record<string, string> = {
  new: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-900",
  tellicalling: "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-950/30 dark:text-violet-300 dark:border-violet-900",
  follow_up: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900",
  technical_offer: "bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-950/30 dark:text-cyan-300 dark:border-cyan-900",
  commercial_offer: "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-300 dark:border-indigo-900",
  negotiation: "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:border-orange-900",
  converted: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900",
  cancelled: "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-300 dark:border-red-900",
  hold: "bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700",
};

const STATUS_DOT: Record<string, string> = {
  new: "bg-blue-500",
  tellicalling: "bg-violet-500",
  follow_up: "bg-amber-500",
  technical_offer: "bg-cyan-500",
  commercial_offer: "bg-indigo-500",
  negotiation: "bg-orange-500",
  converted: "bg-emerald-500",
  cancelled: "bg-red-500",
  hold: "bg-neutral-400",
};

const FollowUpFileRow = ({ fileKey }: { fileKey: string }) => {
  const { mutate: download, isPending: isDownloading } = useDownloadDocument();
  const fileName = fileKey.split("/").pop() ?? fileKey;
  const { data: docs } = useListDocumentsQuery({ file_path: fileKey, limit: 1, include_system_files: true });
  const docId = docs?.[0]?.id;

  const handleAction = (open: boolean) => {
    if (!docId) return;
    if (open) {
      void api
        .get<{ success: boolean; data: { downloadUrl: string } }>(
          `/documents/${docId}/download-url`,
        )
        .then(({ data }) => window.open(data.data.downloadUrl, "_blank", "noopener,noreferrer"));
    } else {
      download(docId);
    }
  };

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/40">
      <span className="min-w-0 truncate text-xs text-neutral-700 dark:text-neutral-dark-800">
        {fileName}
      </span>
      {docId ? (
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => handleAction(true)}
            className="rounded p-1 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-700 dark:hover:bg-neutral-dark-300 dark:hover:text-neutral-dark-900"
            title="View"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={isDownloading}
            onClick={() => handleAction(false)}
            className="rounded p-1 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-700 disabled:opacity-50 dark:hover:bg-neutral-dark-300 dark:hover:text-neutral-dark-900"
            title="Download"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
};

const FollowUpCard = ({ item }: { item: ContactFollowUp }) => {
  const status = item.status ?? "new";
  const colorClass = STATUS_COLORS[status] ?? STATUS_COLORS.new;
  const dotClass = STATUS_DOT[status] ?? STATUS_DOT.new;
  const files = Array.isArray(item.files) ? item.files.filter(Boolean) : [];
  const [showComments, setShowComments] = useState(false);

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
          <span className="text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">
            {item.title || "Follow Up"}
          </span>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${colorClass}`}
        >
          {formatLabel(status)}
        </span>
      </div>

      {item.description ? (
        <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-dark-700">
          {item.description}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-dark-600">
        {item.follow_up_type ? (
          <span className="capitalize">{item.follow_up_type.replace("_", " ")}</span>
        ) : null}
        {item.follow_up_date ? (
          <span className="flex items-center gap-1">
            <CalendarDays className="h-3 w-3" />
            {formatDateTime(item.follow_up_date)}
          </span>
        ) : null}
        {item.next_follow_up_date ? (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Next: {formatDateTime(item.next_follow_up_date)}
          </span>
        ) : null}
        {item.closing_date ? (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Closing: {formatDateTime(item.closing_date)}
          </span>
        ) : null}
        {item.created_by_name ? <span>By {item.created_by_name}</span> : null}
      </div>

      {files.length > 0 ? (
        <div className="mt-3 space-y-1.5">
          {files.map((key) => (
            <FollowUpFileRow key={key} fileKey={key} />
          ))}
        </div>
      ) : null}

      <div className="mt-3 border-t border-neutral-100 pt-3 dark:border-neutral-dark-300">
        <button
          type="button"
          onClick={() => setShowComments((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-brand-600 dark:text-neutral-dark-600 dark:hover:text-brand-400"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {showComments ? "Hide Comments" : "Comments"}
        </button>
        {showComments && item.id ? (
          <div className="mt-3">
            <FollowUpCommentsWrapper followUpId={item.id} />
          </div>
        ) : null}
      </div>
    </div>
  );
};

const LeadDetailPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { leadId = "" } = useParams();
  const { currentRole, authPermissions } = useAppSelector((state) => ({
    currentRole: state.auth.user?.role,
    authPermissions: state.auth.permissions ?? state.auth.user?.permissions ?? [],
  }));
  const isSuperAdmin = currentRole === "super_admin" || authPermissions.includes("*");
  const canViewLead =
    isSuperAdmin ||
    authPermissions.includes("lead:read:all") ||
    authPermissions.includes("lead:read:accessible") ||
    authPermissions.includes("lead:read:own") ||
    authPermissions.includes("lead:read:assigned") ||
    authPermissions.includes("lead:manage");
  const state = (location.state ?? null) as LeadDetailState | null;
  const initialLead = state?.lead;
  const from = typeof state?.from === "string" ? state.from : null;

  const [followUpPanelOpen, setFollowUpPanelOpen] = useState(false);
  const [assignPanelOpen, setAssignPanelOpen] = useState(false);
  const canAssignLead =
    currentRole === "super_admin" ||
    authPermissions.includes("*") ||
    authPermissions.includes("lead:assign") ||
    authPermissions.includes("lead:update:all") ||
    authPermissions.includes("lead:update:accessible") ||
    authPermissions.includes("lead:manage");

  const {
    data: followUpsData,
    isLoading: isFollowUpsLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteContactFollowUpsQuery(leadId || null, {
    contact_type: "lead",
    limit: 10,
  });

  const followUps = useMemo(
    () => followUpsData?.pages.flatMap((p) => p.items) ?? [],
    [followUpsData],
  );

  const { data: freshLead, isLoading } = useLeadByIdQuery(leadId || undefined);

  // Always prefer fresh server data so assigned_users stays up-to-date after saves
  const lead = freshLead ?? initialLead;

  const { data: usersData } = useGetUsersQuery(
    { limit: 100, department: "sales" },
    { enabled: Boolean(lead) },
  );

  const allUsers = useMemo(() => usersData?.data ?? [], [usersData]);
  const assignedUserIds = lead?.assigned_users;

  const assignedUsers = useMemo(() => {
    const ids = Array.isArray(assignedUserIds) ? assignedUserIds : [];
    return ids.map((id) => {
      const user = allUsers.find((u) => u.id === id);
      return {
        id,
        name: user ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email : id,
        email: user?.email ?? null,
        designation: user?.designation ?? null,
      };
    });
  }, [assignedUserIds, allUsers]);

  const displayName = lead?.contact_name?.trim() || "Lead";
  const locationValue = [lead?.city, lead?.state, lead?.pin].filter(Boolean).join(", ");
  const metadataEntries = Object.entries(
    (lead?.metadata && typeof lead.metadata === "object" && !Array.isArray(lead.metadata)) ? lead.metadata : {}
  ).filter(([, value]) => hasValue(value));

  const basicInfoRows = [
    { label: "Name", value: displayName },
    { label: "Company", value: lead?.company_name?.trim() || "" },
    { label: "Designation", value: lead?.designation?.trim() || "" },
    { label: "Status", value: formatLabel(lead?.status) },
  ].filter((row) => hasValue(row.value));

  const contactInfoRows = [
    { label: "Emails", value: lead?.email?.join(", ") || "" },
    { label: "Phone Numbers", value: lead?.phone_no?.join(", ") || "" },
    { label: "Location", value: locationValue },
  ].filter((row) => hasValue(row.value));

  const systemInfoRows = [
    { label: "Contact Type", value: formatLabel(lead?.contact_type)|| "" },
    { label: "Created By", value: formatLabel(lead?.created_by_name) || "" },
    { label: "Updated By", value: formatLabel(lead?.updated_by_name) || "" },
    { label: "Created At", value: formatDateTime(lead?.created_at) },
    { label: "Updated At", value: formatDateTime(lead?.updated_at) },
  ].filter((row) => hasValue(row.value) && row.value !== "—");

  const summaryRows = [
    { label: "Status", value: formatLabel(lead?.status) || "New" },
    { label: "Priority", value: getPriorityLabel(lead?.priority) },
    { label: "Company", value: lead?.company_name?.trim() || "" },
    { label: "Location", value: locationValue },
    { label: "Created At", value: formatDateTime(lead?.created_at) },
  ].filter((row) => hasValue(row.value) && row.value !== "—");

  const handleBack = () => {
    if (from) {
      navigate(from);
      return;
    }
    navigate("/leads");
  };

  if (!canViewLead) {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoading && !lead) {
    return (
      <div className="mx-auto max-w-full space-y-4 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 animate-pulse rounded-lg bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
          <div className="space-y-2">
            <div className="h-5 w-40 animate-pulse rounded bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
            <div className="h-4 w-56 animate-pulse rounded bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="h-64 animate-pulse rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
            <div className="h-40 animate-pulse rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
          </div>
          <div className="space-y-4">
            <div className="h-40 animate-pulse rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
            <div className="h-56 animate-pulse rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
          </div>
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="mx-auto max-w-full space-y-4 px-4 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-900"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">
              Lead Details
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-dark-600">
              The selected lead could not be loaded.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-brand-50 p-3 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
              <Target className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-dark-950">
                Lead not found
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-dark-700">
                This lead could not be found. It may have been removed or you may not have access.
              </p>
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Leads
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-full space-y-4 px-4 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-900"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">
              Lead Details
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-dark-600">
              View lead information and follow up history
            </p>
          </div>
        </div>
        {canAssignLead ? (
          <button
            type="button"
            onClick={() => setAssignPanelOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-700 shadow-sm hover:bg-neutral-50 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
          >
            <UserPlus className="h-4 w-4" />
            Assign User
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:h-[720px] lg:grid-cols-3">
        <div className="space-y-4 scrollbar-hide lg:col-span-2 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          {/* Overview card */}
          <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-neutral-500 dark:text-neutral-dark-600" />
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    Lead Overview
                  </h3>
                </div>
                <h2 className="mt-3 break-words text-xl font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  {displayName}
                </h2>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-dark-700">
                  {lead?.designation?.trim() || "Lead record"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${
                    STATUS_COLORS[lead.status] ?? STATUS_COLORS.new
                  }`}
                >
                  {formatLabel(lead.status) || "New"}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {summaryRows.map((row) => (
                row.label === "Priority" ? (
                  <div key={row.label} className="rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/40">
                    <p className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-dark-600">Priority</p>
                    <span className={`mt-1 ${PRIORITY_BADGE[String(lead.priority || "").toLowerCase()] ?? PRIORITY_BADGE.low}`}>
                      {row.value}
                    </span>
                  </div>
                ) : (
                  <DetailChip
                    key={row.label}
                    label={row.label}
                    value={row.value}
                    tone={row.label === "Status" && lead.status === "converted" ? "success" : "neutral"}
                  />
                )
              ))}
            </div>

            {/* Assigned users */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-4 dark:border-neutral-dark-300">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-dark-600">Assigned to:</span>
              {assignedUsers.length > 0 ? (
                assignedUsers.map((u) => (
                  <span
                    key={u.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-900"
                  >
                    <UserRound className="h-3 w-3" />
                    {u.name}
                  </span>
                ))
              ) : (
                canAssignLead ? (
                  <button
                    type="button"
                    onClick={() => setAssignPanelOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
                  >
                    <UserPlus className="h-3 w-3" />
                    Assign someone
                  </button>
                ) : (
                  <span className="text-xs text-neutral-400 dark:text-neutral-dark-500">
                    No users assigned yet.
                  </span>
                )
              )}
            </div>
          </div>

          {/* Description */}
          <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
            <div className="mb-2 flex items-center gap-2">
              <Info className="h-4 w-4 text-neutral-500" />
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">Description</h3>
            </div>
            {lead.description?.trim() ? (
              <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-dark-700">
                {lead.description.trim()}
              </p>
            ) : (
              <p className="text-sm text-neutral-400 dark:text-neutral-dark-500">No description provided.</p>
            )}
          </div>

          {/* Follow Up History */}
          <div className="rounded-xl border border-neutral-200 bg-white dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
            <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-dark-300">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-neutral-500 dark:text-neutral-dark-600" />
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  Follow Up History
                </h3>
                {followUps.length > 0 ? (
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600 dark:bg-neutral-dark-300 dark:text-neutral-dark-700">
                    {followUps.length}
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setFollowUpPanelOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Follow Up
              </button>
            </div>

            <div className="max-h-[480px] overflow-y-auto p-4">
              {isFollowUpsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-20 animate-pulse rounded-xl bg-neutral-100 dark:bg-neutral-dark-300/30"
                    />
                  ))}
                </div>
              ) : followUps.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <History className="h-8 w-8 text-neutral-300 dark:text-neutral-dark-400" />
                  <p className="text-sm text-neutral-500 dark:text-neutral-dark-600">
                    No follow ups yet
                  </p>
                  <button
                    type="button"
                    onClick={() => setFollowUpPanelOpen(true)}
                    className="mt-1 text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
                  >
                    Add the first follow up
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {followUps.map((fu) => (
                    <FollowUpCard key={fu.id ?? fu.created_at} item={fu} />
                  ))}
                  {hasNextPage ? (
                    <button
                      type="button"
                      disabled={isFetchingNextPage}
                      onClick={() => void fetchNextPage()}
                      className="w-full rounded-lg border border-neutral-200 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-dark-300 dark:text-neutral-dark-700 dark:hover:bg-neutral-dark-200"
                    >
                      {isFetchingNextPage ? "Loading..." : "Load more"}
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right sidebar */}
        <div className="mb-2 h-[720px] space-y-4 overflow-y-auto scrollbar-hide lg:mb-0 lg:h-full">
          {basicInfoRows.length > 0 ? (
            <Section title="Basic Information" icon={<UserRound className="h-4 w-4" />}>
              {basicInfoRows.map((row) => (
                <InfoRow key={row.label} label={row.label} value={row.value} />
              ))}
            </Section>
          ) : null}

          {contactInfoRows.length > 0 ? (
            <Section title="Contact Information" icon={<Mail className="h-4 w-4" />}>
              {contactInfoRows.map((row) => (
                <InfoRow key={row.label} label={row.label} value={row.value} />
              ))}
            </Section>
          ) : null}

          {systemInfoRows.length > 0 ? (
            <Section title="System Information" icon={<Clock className="h-4 w-4" />}>
              {systemInfoRows.map((row) => (
                <InfoRow key={row.label} label={row.label} value={row.value} />
              ))}
            </Section>
          ) : null}

          {/* Assigned users sidebar section */}
          <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
            <div className="mb-3 flex items-center justify-between border-b border-neutral-200 pb-3 dark:border-neutral-dark-300">
              <div className="flex items-center gap-2">
                <span className="text-neutral-500 dark:text-neutral-dark-600"><UserRound className="h-4 w-4" /></span>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">Assigned Users</h3>
              </div>
              {canAssignLead ? (
                <button
                  type="button"
                  onClick={() => setAssignPanelOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-50 dark:border-neutral-dark-300 dark:text-neutral-dark-700 dark:hover:bg-neutral-dark-200"
                >
                  <UserPlus className="h-3 w-3" />
                  {assignedUsers.length > 0 ? "Edit" : "Assign"}
                </button>
              ) : null}
            </div>
            {assignedUsers.length > 0 ? (
              <div className="space-y-2">
                {assignedUsers.map((u) => (
                  <div key={u.id} className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">{u.name}</p>
                      {u.email ? (
                        <p className="truncate text-xs text-neutral-500 dark:text-neutral-dark-600">{u.email}</p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-400 dark:text-neutral-dark-500">No users assigned yet.</p>
            )}
          </div>

          {metadataEntries.length > 0 ? (
            <Section title="Metadata" icon={<Tag className="h-4 w-4" />}>
              {metadataEntries.map(([key, value]) => (
                <div key={key} className="border-b border-neutral-100 py-2 last:border-0 dark:border-neutral-dark-300">
                  <div className="mb-1 text-xs font-medium text-neutral-500 dark:text-neutral-dark-600">
                    {formatLabel(key)}
                  </div>
                  <span className="break-words text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">
                    {formatDisplayValue(value) || "—"}
                  </span>
                </div>
              ))}
            </Section>
          ) : null}
        </div>
      </div>

      <ContactFollowUpPanel
        open={followUpPanelOpen}
        onClose={() => setFollowUpPanelOpen(false)}
        contactId={leadId || null}
        contactType="lead"
        initialValues={{ status: (lead.status as FollowUpStatus) ?? "new" }}
      />

      {canAssignLead ? (
        <AssignLeadPanel
          open={assignPanelOpen}
          onClose={() => setAssignPanelOpen(false)}
          lead={lead}
        />
      ) : null}
    </div>
  );
};

export default LeadDetailPage;
