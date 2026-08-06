import { type ReactNode, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  History,
  Info,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  Tag,
  UserRound,
} from "lucide-react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  type FileContactItem,
  type ImportFileItem,
  useImportFileContactsQuery,
} from "@/services/operations/salesImport/api";
import EditFileContactDrawer from "@/components/core/contact/EditFileContactDrawer";
import { useAppSelector } from "@/store/hooks";
import {
  useInfiniteContactFollowUpsQuery,
  type ContactFollowUp,
} from "@/services/operations/contactAPI";
import ContactFollowUpPanel from "@/components/core/contact/ContactFollowUpPanel";
import { useDownloadDocument, useListDocumentsQuery } from "@/services/operations/documentAPI";
import { api } from "@/services/api";
import FollowUpCommentsWrapper from "@/components/core/comments/FollowUpCommentsWrapper";

type ImportFileContactDetailState = {
  from?: string;
  contact?: FileContactItem;
  importFile?: ImportFileItem;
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

const parseStructuredMetadataValue = (value: unknown): unknown => {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return value;
  }

  if (
    (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
    (trimmed.startsWith("{") && trimmed.endsWith("}"))
  ) {
    try {
      return JSON.parse(trimmed) as unknown;
    } catch {
      return value;
    }
  }

  return value;
};

const parseVariantRows = (value: unknown): Array<Record<string, unknown>> => {
  if (typeof value !== "string") {
    return [];
  }

  const trimmed = value.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
    return [];
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is Record<string, unknown> =>
            Boolean(entry) && typeof entry === "object" && !Array.isArray(entry),
        )
      : [];
  } catch {
    return [];
  }
};

const sortMetadataValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(sortMetadataValue);
  }

  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = sortMetadataValue((value as Record<string, unknown>)[key]);
        return acc;
      }, {});
  }

  return value;
};

const dedupeMetadataRows = (rows: Array<Record<string, unknown>>) => {
  const seen = new Set<string>();

  return rows.filter((row) => {
    const cacheKey = JSON.stringify(sortMetadataValue(row));
    if (seen.has(cacheKey)) {
      return false;
    }
    seen.add(cacheKey);
    return true;
  });
};

const normalizeMetadataValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return dedupeMetadataRows(
      value.flatMap((entry) => {
        const normalizedEntry = normalizeMetadataValue(entry);
        return Array.isArray(normalizedEntry)
          ? normalizedEntry
          : normalizedEntry
            ? [normalizedEntry]
            : [];
      }),
    );
  }

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const { variants, ...rest } = record;
    const normalizedRest = Object.fromEntries(
      Object.entries(rest)
        .map(([key, itemValue]) => [
          key,
          normalizeMetadataValue(parseStructuredMetadataValue(itemValue)),
        ])
        .filter(([, itemValue]) => hasValue(itemValue)),
    );
    const variantRows = parseVariantRows(variants);
    const hasBaseFields = Object.keys(normalizedRest).length > 0;

    if (variantRows.length === 0) {
      return hasBaseFields ? normalizedRest : null;
    }

    return dedupeMetadataRows(hasBaseFields ? [normalizedRest, ...variantRows] : variantRows);
  }

  return parseStructuredMetadataValue(value);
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

const MetadataKeyValueTable = ({ entries }: { entries: Array<[string, unknown]> }) => (
  <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-dark-300">
    <div className="divide-y divide-neutral-200 dark:divide-neutral-dark-300">
      {entries.map(([itemKey, itemValue]) => (
        <div
          key={itemKey}
          className="grid grid-cols-[minmax(110px,160px)_1fr] gap-3 bg-white px-3 py-2.5 dark:bg-neutral-dark-100"
        >
          <div className="text-xs font-medium text-neutral-500 dark:text-neutral-dark-600">
            {formatLabel(itemKey)}
          </div>
          <div className="break-words text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">
            {formatDisplayValue(parseStructuredMetadataValue(itemValue)) || "—"}
          </div>
        </div>
      ))}
    </div>
  </div>
);

const MetadataArrayTable = ({ items }: { items: Array<Record<string, unknown>> }) => (
  <div className="space-y-3">
    {items.map((item, index) => {
      const entries = Object.entries(item).sort(([, leftValue], [, rightValue]) => {
        const leftHasValue = hasValue(leftValue);
        const rightHasValue = hasValue(rightValue);
        if (leftHasValue === rightHasValue) return 0;
        return leftHasValue ? -1 : 1;
      });

      return (
        <div key={index} className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-dark-600">
            Item {index + 1}
          </div>
          <MetadataKeyValueTable entries={entries} />
        </div>
      );
    })}
  </div>
);

const MetadataValue = ({ value }: { value: unknown }) => {
  const parsedValue = normalizeMetadataValue(value);

  if (!hasValue(parsedValue)) {
    return <span className="text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">—</span>;
  }

  if (Array.isArray(parsedValue)) {
    const allObjects = parsedValue.every(
      (item) => item && typeof item === "object" && !Array.isArray(item),
    );

    if (allObjects) {
      return <MetadataArrayTable items={parsedValue as Array<Record<string, unknown>>} />;
    }

    return (
      <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-dark-300">
        <div className="divide-y divide-neutral-200 dark:divide-neutral-dark-300">
          {parsedValue.map((item, index) => (
            <div
              key={index}
              className="grid grid-cols-[48px_1fr] gap-3 bg-white px-3 py-2.5 dark:bg-neutral-dark-100"
            >
              <div className="text-xs font-medium text-neutral-500 dark:text-neutral-dark-600">
                {index + 1}
              </div>
              <div className="break-words text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">
                {formatDisplayValue(item) || "—"}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (parsedValue && typeof parsedValue === "object") {
    const entries = Object.entries(parsedValue).sort(([, leftValue], [, rightValue]) => {
      const leftHasValue = hasValue(leftValue);
      const rightHasValue = hasValue(rightValue);
      if (leftHasValue === rightHasValue) return 0;
      return leftHasValue ? -1 : 1;
    });
    return <MetadataKeyValueTable entries={entries} />;
  }

  return (
    <span className="text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">
      {formatDisplayValue(parsedValue)}
    </span>
  );
};

const MetadataRow = ({ label, value }: { label: string; value: unknown }) => (
  <div className="border-b border-neutral-100 py-3 last:border-0 dark:border-neutral-dark-300">
    <div className="mb-2 text-xs font-medium text-neutral-500 dark:text-neutral-dark-600">{label}</div>
    <MetadataValue value={value} />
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
  const { data: docs } = useListDocumentsQuery({ file_path: fileKey, limit: 1 });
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
        {item.created_by_name ? (
          <span>By {item.created_by_name}</span>
        ) : null}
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

const ImportFileContactDetailPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { importFileId = "", contactId = "" } = useParams();
  const { currentRole, authPermissions } = useAppSelector((state) => ({
    currentRole: state.auth.user?.role,
    authPermissions: state.auth.permissions ?? state.auth.user?.permissions ?? [],
  }));
  const isSuperAdmin = currentRole === "super_admin" || authPermissions.includes("*");
  const canViewFileContact =
    isSuperAdmin ||
    authPermissions.includes("file-contact:read:own") ||
    authPermissions.includes("file-contact:read:all") ||
    authPermissions.includes("file-contact:manage");
  const state = (location.state ?? null) as ImportFileContactDetailState | null;
  const initialContact = state?.contact;
  const initialImportFile = state?.importFile;
  const from = typeof state?.from === "string" ? state.from : null;
  const fetchLimit = 100;

  const [followUpPanelOpen, setFollowUpPanelOpen] = useState(false);
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);

  const {
    data: followUpsData,
    isLoading: isFollowUpsLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteContactFollowUpsQuery(contactId || null, {
    contact_type: "file_contact",
    limit: 10,
  });

  const followUps = useMemo(
    () => followUpsData?.pages.flatMap((p) => p.items) ?? [],
    [followUpsData],
  );

  const { data, isLoading } = useImportFileContactsQuery(
    importFileId,
    {
      page: 1,
      limit: fetchLimit,
    },
  );

  const contact = useMemo(
    () => data?.items.find((item) => item.id === contactId) ?? initialContact,
    [contactId, data?.items, initialContact],
  );
  const importFile = data?.importFile ?? initialImportFile;
  const displayName = contact?.name?.trim() || "Imported Contact";
  const descriptionText = contact?.notes?.trim() || "";
  const metadataEntries = Object.entries(contact?.metadata ?? {}).sort(([, leftValue], [, rightValue]) => {
    const leftHasValue = hasValue(leftValue);
    const rightHasValue = hasValue(rightValue);
    if (leftHasValue === rightHasValue) return 0;
    return leftHasValue ? -1 : 1;
  });
  const companyNameFromMetadata =
    typeof contact?.metadata?.company_name === "string" ? contact.metadata.company_name.trim() : "";
  const importFileName =
    typeof contact?.metadata?.import_file_name === "string" && contact.metadata.import_file_name.trim()
      ? contact.metadata.import_file_name.trim()
      : importFile?.name || "";
  const rawMetadataPreview =
    typeof contact?.metadata?.raw_metadata === "string" ? contact.metadata.raw_metadata.trim() : "";
  const locationValue = [contact?.city, contact?.state, contact?.pin].filter(Boolean).join(", ");

  const basicInfoRows = [
    { label: "Name", value: displayName },
    { label: "Company", value: contact?.company_name?.trim() || companyNameFromMetadata },
    { label: "Designation", value: contact?.designation?.trim() || "" },
    { label: "Status", value: formatLabel(contact?.status) },
    { label: "Lead Transfer", value: contact?.is_transferred_to_lead ? "Transferred" : "Pending" },
  ].filter((row) => hasValue(row.value));

  const contactInfoRows = [
    { label: "Emails", value: contact?.email?.join(", ") || "" },
    { label: "Phone Numbers", value: contact?.phone_no?.join(", ") || "" },
    { label: "Location", value: locationValue },
  ].filter((row) => hasValue(row.value));

  const systemInfoRows = [
    {
      label: "Import File",
      value: importFileName,
    },
    {
      label: "Created By",
      value: importFile?.created_by_name || contact?.created_by || "",
    },
    {
      label: "Updated By",
      value: contact?.updated_by_name || "",
    },
    {
      label: "Created At",
      value: formatDateTime(contact?.created_at),
    },
    {
      label: "Updated At",
      value: formatDateTime(contact?.updated_at),
    },
  ].filter((row) => hasValue(row.value) && row.value !== "—");

  const summaryRows = [
    { label: "Import Status", value: formatLabel(contact?.status) || "New" },
    {
      label: "Lead Status",
      value: contact?.is_transferred_to_lead ? "Transferred to lead" : "Waiting for transfer",
    },
    { label: "Imported By", value: importFile?.created_by_name || contact?.created_by || "" },
    { label: "Imported At", value: formatDateTime(contact?.created_at) },
  ].filter((row) => hasValue(row.value) && row.value !== "—");

  const handleBack = () => {
    if (from) {
      navigate(from);
      return;
    }

    navigate(importFileId ? `/sales-imports/${importFileId}` : "/sales-imports");
  };

  if (!canViewFileContact) {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoading && !contact) {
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

  if (!contact) {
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
              Imported Contact Details
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-dark-600">
              The selected imported contact could not be loaded.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-brand-50 p-3 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-dark-950">
                Contact not found
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-dark-700">
                This page only reads imported contact data from the Sales Import module, so it does not call the
                normal contact or follow-up APIs.
              </p>
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Import File
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-full space-y-4 px-4 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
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
              Contact Details
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-dark-600">
              View imported contact information and metadata
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEditDrawerOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          <Pencil className="h-4 w-4" />
          Edit Contact
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-neutral-500 dark:text-neutral-dark-600" />
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    Import Overview
                  </h3>
                </div>
                <h2 className="mt-3 break-words text-xl font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  {displayName}
                </h2>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-dark-700">
                  {contact?.designation?.trim() || "Imported contact record"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium capitalize text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                  {formatLabel(contact?.status) || "New"}
                </span>
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                    contact.is_transferred_to_lead
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
                  }`}
                >
                  {contact.is_transferred_to_lead ? "Transferred to Lead" : "Pending Transfer"}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {summaryRows.map((row) => (
                <DetailChip
                  key={row.label}
                  label={row.label}
                  value={row.value}
                  tone={row.label === "Lead Status" && contact.is_transferred_to_lead ? "success" : "neutral"}
                />
              ))}
            </div>
          </div>

          {descriptionText ? (
            <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
              <div className="mb-2 flex items-center gap-2">
                <Info className="h-4 w-4 text-neutral-500" />
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">Notes</h3>
              </div>
              <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-dark-700">
                {descriptionText}
              </p>
            </div>
          ) : null}

          {rawMetadataPreview ? (
            <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
              <div className="mb-2 flex items-center gap-2">
                <Tag className="h-4 w-4 text-neutral-500" />
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  Raw Metadata Preview
                </h3>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-600 dark:text-neutral-dark-700">
                {rawMetadataPreview}
              </p>
            </div>
          ) : null}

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

        <div className="mb-2 h-[720px] space-y-4 overflow-y-auto scrollbar-hide">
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

          {metadataEntries.length > 0 ? (
            <Section title="Metadata" icon={<Tag className="h-4 w-4" />}>
              {metadataEntries.map(([key, value]) => (
                <MetadataRow key={key} label={formatLabel(key)} value={value} />
              ))}
            </Section>
          ) : null}
        </div>
      </div>
      <ContactFollowUpPanel
        open={followUpPanelOpen}
        onClose={() => setFollowUpPanelOpen(false)}
        contactId={contactId || null}
        contactType="file_contact"
      />

      <EditFileContactDrawer
        open={editDrawerOpen}
        contact={contact}
        onClose={() => setEditDrawerOpen(false)}
      />
    </div>
  );
};

export default ImportFileContactDetailPage;
