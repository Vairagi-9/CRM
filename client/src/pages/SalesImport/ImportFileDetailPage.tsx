import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { CalendarDays, Check, FileSpreadsheet, Send, Filter as FilterIcon, BarChart2, Users, Building2, MapPin, TrendingUp, Plus, Pencil } from "lucide-react";
import ContactFollowUpPanel from "@/components/core/contact/ContactFollowUpPanel";
import ContactTaskCreateDrawer, { type ContactTaskCreateFormState } from "@/components/core/contact/ContactTaskCreateDrawer";
import EditFileContactDrawer from "@/components/core/contact/EditFileContactDrawer";
import CommonDataView from "@/components/core/table/CommonDataView";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import CommonToolbar from "@/components/core/table/CommonToolbar";
import CommonFilterPanel from "@/components/core/table/CommonFilterPanel";
import type { FilterValues, FilterFieldConfig } from "@/components/core/table/CommonFilterPanel";
import {
  useImportFileContactsQuery,
  useImportFileAnalyticsQuery,
  useTransferFileContactsToLeadMutation,
  type FileContactItem,
  type ImportFileAnalytics,
} from "@/services/operations/salesImport/api";
import type { FollowUpStatus } from "@/services/operations/contactAPI";
import { canCreateTasks } from "@/pages/tasks/taskUiShared";
import { useAppSelector } from "@/store/hooks";
import appToast from '@/components/common/toast';

const STATUS_COLOR_MAP: Record<string, string> = {
  new: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  tellicalling: "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
  follow_up: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-300",
  opportunity: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  converted: "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300",
  sld: "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300",
  technical_offer: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
  approved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  po: "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
  hold: "bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300",
};

const StatusBadge = ({ value }: { value?: string | null }) => {
  const status = String(value || "new");
  const cls = STATUS_COLOR_MAP[status] ?? "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${cls}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
};

const METADATA_COLUMN_PREFIX = "metadata__";
const HIDDEN_METADATA_COLUMNS = new Set(["company_name"]);

type FileContactTableRow = FileContactItem & Record<string, unknown>;

const FOLLOW_UP_STATUS_VALUES: ReadonlySet<FollowUpStatus> = new Set([
  "new",
  "tellicalling",
  "follow_up",
  "technical_offer",
  "commercial_offer",
  "negotiation",
  "converted",
  "cancelled",
  "hold",
]);

const FILE_CONTACT_ALLOWED_STATUSES: FollowUpStatus[] = [
  "new",
  "tellicalling",
  "follow_up",
  "hold",
  "cancelled",
];

const FILE_CONTACT_STATUS_FILTER_OPTIONS = [
  { value: "", label: "All" },
  { value: "new", label: "New" },
  { value: "tellicalling", label: "Tellicalling" },
  { value: "follow_up", label: "Follow Up" },
  { value: "hold", label: "Hold" },
  { value: "cancelled", label: "Cancelled" },
];

const FILE_CONTACT_TRANSFER_FILTER_OPTIONS = [
  { value: "", label: "All" },
  { value: "true", label: "Transferred" },
  { value: "false", label: "Pending" },
];

const filterFileContactOptions = (
  options: Array<{ value: string; label: string }>,
  inputValue: string,
) => {
  const query = inputValue.trim().toLowerCase();
  if (!query) return options;
  return options.filter(
    (option) =>
      option.label.toLowerCase().includes(query) ||
      option.value.toLowerCase().includes(query),
  );
};

const FILE_CONTACT_FILTER_FIELDS: FilterFieldConfig[] = [
  {
    key: "status",
    label: "Status",
    type: "select",
    options: FILE_CONTACT_STATUS_FILTER_OPTIONS,
    placeholder: "Select status...",
    asyncLoadOptions: async (inputValue) =>
      filterFileContactOptions(FILE_CONTACT_STATUS_FILTER_OPTIONS, inputValue),
  },
  { key: "company_name", label: "Company Name", type: "text", placeholder: "Search company..." },
  { key: "city", label: "City", type: "text", placeholder: "Search city..." },
  { key: "designation", label: "Designation", type: "text", placeholder: "Search designation..." },
  {
    key: "is_transferred_to_lead",
    label: "Transferred to Lead",
    type: "select",
    options: FILE_CONTACT_TRANSFER_FILTER_OPTIONS,
    placeholder: "Select transfer status...",
    asyncLoadOptions: async (inputValue) =>
      filterFileContactOptions(FILE_CONTACT_TRANSFER_FILTER_OPTIONS, inputValue),
  },
];

const toFollowUpStatus = (value?: string | null): FollowUpStatus =>
  value && FOLLOW_UP_STATUS_VALUES.has(value as FollowUpStatus)
    ? (value as FollowUpStatus)
    : "new";

const formatContactTaskTitle = (contact: FileContactItem) => {
  const name = contact.name?.trim() || "";
  const companyName = contact.company_name?.trim() || "";

  if (name && companyName) {
    return `Follow up with ${name} - ${companyName}`;
  }

  return name || companyName || "Follow up with contact";
};

const formatContactTaskDescription = (contact: FileContactItem) => {
  const parts: string[] = [];
  
  if (contact.name) parts.push(`Name: ${contact.name}`);
  if (contact.company_name) parts.push(`Company: ${contact.company_name}`);
  if (contact.designation) parts.push(`Designation: ${contact.designation}`);
  if (contact.email && Array.isArray(contact.email) && contact.email.length > 0) {
    parts.push(`Emails: ${contact.email.join(", ")}`);
  }
  if (contact.phone_no && Array.isArray(contact.phone_no) && contact.phone_no.length > 0) {
    parts.push(`Phone Numbers: ${contact.phone_no.join(", ")}`);
  }
  if (contact.city) parts.push(`City: ${contact.city}`);
  if (contact.state) parts.push(`State: ${contact.state}`);
  if (contact.status) parts.push(`Status: ${contact.status}`);
  
  if (contact.metadata) {
    const metadataStr = formatMetadataForDescription(contact.metadata);
    if (metadataStr) parts.push(`Metadata:\n${metadataStr}`);
  }
  
  return parts.join("\n");
};

const formatMetadataForDescription = (metadata: Record<string, unknown> | null | undefined): string => {
  if (!metadata) return "";
  
  const entries = Object.entries(metadata)
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== "")
    .map(([key, value]) => `${key}: ${formatMetadataCellValue(value)}`);
  
  return entries.join(", ");
};

const formatBulkContactTaskTitle = (contacts: FileContactItem[]) => {
  if (contacts.length === 1) {
    return formatContactTaskTitle(contacts[0]!);
  }

  return `Follow up with ${contacts.length} contacts`;
};

const getTaskContactName = (contact: FileContactItem) => 
  contact.name?.trim() || contact.company_name?.trim() || contact.id;

const formatLabel = (value: string): string =>
  value
    .split(/[_.\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const formatMetadataCellValue = (value: unknown): string => {
  if (value === null || value === undefined) return "-";
  if (typeof value === "string") return value.trim() || "-";
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    const formattedItems = value
      .map((item) => formatMetadataCellValue(item))
      .filter((item) => item !== "-");

    return formattedItems.length > 0 ? formattedItems.join(", ") : "-";
  }

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

const flattenMetadata = (
  value: Record<string, unknown> | null | undefined,
  prefix = "",
): Record<string, unknown> => {
  if (!value) {
    return {};
  }

  return Object.entries(value).reduce<Record<string, unknown>>((acc, [key, itemValue]) => {
    const nextKey = prefix ? `${prefix}.${key}` : key;

    if (
      itemValue &&
      typeof itemValue === "object" &&
      !Array.isArray(itemValue) &&
      Object.keys(itemValue as Record<string, unknown>).length > 0
    ) {
      return {
        ...acc,
        ...flattenMetadata(itemValue as Record<string, unknown>, nextKey),
      };
    }

    acc[nextKey] = itemValue;
    return acc;
  }, {});
};

const toMetadataFieldName = (key: string) =>
  `${METADATA_COLUMN_PREFIX}${key.replace(/[^a-zA-Z0-9_]+/g, "_")}`;

const getColumnStorageKey = (fileId: string) => `salesImportFileContacts_${fileId}_v2`;

const loadSavedColumnOrder = (fileId: string): string[] => {
  try {
    return JSON.parse(localStorage.getItem(`${getColumnStorageKey(fileId)}_columnOrder`) || "[]") as string[];
  } catch {
    return [];
  }
};

const STATUS_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  new:              { bg: "bg-neutral-100 dark:bg-neutral-800",       text: "text-neutral-600 dark:text-neutral-300",  dot: "bg-neutral-400" },
  tellicalling:     { bg: "bg-blue-50 dark:bg-blue-500/10",           text: "text-blue-700 dark:text-blue-300",        dot: "bg-blue-500" },
  follow_up:        { bg: "bg-amber-50 dark:bg-amber-500/10",         text: "text-amber-700 dark:text-amber-300",      dot: "bg-amber-500" },
  technical_offer:  { bg: "bg-violet-50 dark:bg-violet-500/10",       text: "text-violet-700 dark:text-violet-300",    dot: "bg-violet-500" },
  opportunity:      { bg: "bg-cyan-50 dark:bg-cyan-500/10",           text: "text-cyan-700 dark:text-cyan-300",        dot: "bg-cyan-500" },
  converted:        { bg: "bg-emerald-50 dark:bg-emerald-500/10",     text: "text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500" },
  approved:         { bg: "bg-green-50 dark:bg-green-500/10",         text: "text-green-700 dark:text-green-300",      dot: "bg-green-500" },
  sld:              { bg: "bg-teal-50 dark:bg-teal-500/10",           text: "text-teal-700 dark:text-teal-300",        dot: "bg-teal-500" },
  po:               { bg: "bg-indigo-50 dark:bg-indigo-500/10",       text: "text-indigo-700 dark:text-indigo-300",    dot: "bg-indigo-500" },
  cancelled:        { bg: "bg-red-50 dark:bg-red-500/10",             text: "text-red-700 dark:text-red-300",          dot: "bg-red-500" },
};

const DEFAULT_STATUS_COLOR = { bg: "bg-neutral-100 dark:bg-neutral-800", text: "text-neutral-600 dark:text-neutral-300", dot: "bg-neutral-400" };

const FileAnalyticsSection = ({
  analytics,
  isLoading,
}: {
  analytics?: ImportFileAnalytics | null;
  isLoading: boolean;
}) => {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-neutral-100 dark:bg-neutral-800" />
          ))}
        </div>
      </div>
    );
  }

  if (!analytics) return null;

  const total = analytics.total_contacts || 1;

  const contactStatuses: { key: keyof ImportFileAnalytics; label: string }[] = [
    { key: "status_new",             label: "New" },
    { key: "status_tellicalling",    label: "Tellicalling" },
    { key: "status_follow_up",       label: "Follow Up" },
    { key: "status_technical_offer", label: "Technical Offer" },
    { key: "status_opportunity",     label: "Opportunity" },
    { key: "status_converted",       label: "Converted" },
    { key: "status_approved",        label: "Approved" },
    { key: "status_sld",             label: "SLD" },
    { key: "status_po",              label: "PO" },
    { key: "status_cancelled",       label: "Cancelled" },
  ];

  const activeStatuses = contactStatuses.filter((s) => (analytics[s.key] as number) > 0);

  const kpiCards = [
    { icon: <BarChart2 className="h-4 w-4" />, label: "Total Contacts", value: analytics.total_contacts.toLocaleString(), color: "text-brand-600 dark:text-brand-400", iconBg: "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400" },
    { icon: <TrendingUp className="h-4 w-4" />, label: "Leads Created", value: analytics.total_leads.toLocaleString(), color: "text-emerald-600 dark:text-emerald-400", iconBg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400" },
    { icon: <Building2 className="h-4 w-4" />, label: "Companies", value: analytics.unique_companies.toLocaleString(), color: "text-violet-600 dark:text-violet-400", iconBg: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400", tooltip: analytics.top_companies?.slice(0, 5).map((c) => `${c.company_name} (${c.contact_count})`).join("\n") },
    { icon: <MapPin className="h-4 w-4" />, label: "Cities", value: analytics.unique_cities.toLocaleString(), color: "text-amber-600 dark:text-amber-400", iconBg: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400", tooltip: analytics.top_cities?.slice(0, 5).map((c) => `${c.city} (${c.contact_count})`).join("\n") },
    { icon: <MapPin className="h-4 w-4" />, label: "States", value: analytics.unique_states.toLocaleString(), color: "text-cyan-600 dark:text-cyan-400", iconBg: "bg-cyan-50 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-400", tooltip: analytics.top_states?.slice(0, 5).map((s) => `${s.state} (${s.contact_count})`).join("\n") },
    { icon: <Users className="h-4 w-4" />, label: "With Email", value: analytics.contacts_with_email.toLocaleString(), color: "text-blue-600 dark:text-blue-400", iconBg: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400" },
    { icon: <Users className="h-4 w-4" />, label: "With Phone", value: analytics.contacts_with_phone.toLocaleString(), color: "text-indigo-600 dark:text-indigo-400", iconBg: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400" },
  ];

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
      <div className="mb-4 flex items-center gap-2">
        <BarChart2 className="h-4 w-4 text-brand-600 dark:text-brand-400" />
        <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">File Analytics</span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            title={card.tooltip}
            className="flex flex-col gap-2 rounded-xl border border-neutral-100 bg-neutral-50 p-3 dark:border-neutral-700/50 dark:bg-neutral-800/50"
          >
            <div className={`w-fit rounded-lg p-1.5 ${card.iconBg}`}>{card.icon}</div>
            <div>
              <p className={`text-lg font-bold leading-none ${card.color}`}>{card.value}</p>
              <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">{card.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Status Breakdown */}
      {activeStatuses.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">Status Breakdown</p>
          {/* Stacked bar */}
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
            {activeStatuses.map(({ key }) => {
              const count = analytics[key] as number;
              const pct = (count / total) * 100;
              const statusKey = key.replace("status_", "");
              const colors = STATUS_COLORS[statusKey] ?? DEFAULT_STATUS_COLOR;
              return (
                <div
                  key={key}
                  className={`h-full ${colors.dot}`}
                  style={{ width: `${pct}%` }}
                  title={`${statusKey.replace(/_/g, " ")}: ${count}`}
                />
              );
            })}
          </div>
          {/* Status pills */}
          <div className="mt-2.5 flex flex-wrap gap-2">
            {activeStatuses.map(({ key, label }) => {
              const count = analytics[key] as number;
              const pct = Math.round((count / total) * 100);
              const statusKey = key.replace("status_", "");
              const colors = STATUS_COLORS[statusKey] ?? DEFAULT_STATUS_COLOR;
              return (
                <span
                  key={key}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${colors.bg} ${colors.text}`}
                  title={`${label}: ${count.toLocaleString()}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${colors.dot}`} />
                  {label}
                  <span className="opacity-60">·</span>
                  <span className="font-semibold">{count.toLocaleString()}</span>
                  <span className="opacity-50">({pct}%)</span>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const ImportFileDetailPage = () => {
  const { importFileId = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const permissions = useAppSelector((state) => state.auth.permissions);
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterValues>({});
  const [pendingFilters, setPendingFilters] = useState<FilterValues>({});
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [tableKey, setTableKey] = useState(0);
  const clearSelection = () => { setSelectedIds([]); setTableKey((k) => k + 1); };
  const [selectedContact, setSelectedContact] = useState<FileContactItem | null>(null);
  const [editContact, setEditContact] = useState<FileContactItem | null>(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showTaskCreate, setShowTaskCreate] = useState(false);
  const [taskCreateContacts, setTaskCreateContacts] = useState<Array<{ id: string; name: string; description?: string }>>([]);
  const [taskCreateInitialValues, setTaskCreateInitialValues] = useState<ContactTaskCreateFormState>({
    title: "",
    description: "",
    assignedTo: "",
    priority: "medium",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    dueDate: "",
    estimatedTime: "",
  });
  const { data, isLoading } = useImportFileContactsQuery(importFileId, {
    page,
    limit: pageSize,
    search: search || undefined,
    status: filters.status || undefined,
    company_name: filters.company_name || undefined,
    city: filters.city || undefined,
    designation: filters.designation || undefined,
    is_transferred_to_lead: filters.is_transferred_to_lead || undefined,
  });
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useImportFileAnalyticsQuery(importFileId);
  const { mutate: transferToLead, isPending: isTransferring } = useTransferFileContactsToLeadMutation();
  const detailBackPath = `${location.pathname}${location.search}`;

  const canCreateTask = canCreateTasks({ currentUserId, currentUserRole, permissions });
  const canShowCreateTask = canCreateTask && selectedIds.length > 0;

  const handleApplyFilters = (nextFilters: FilterValues) => {
    setFilters(nextFilters);
    setPage(1);
  };

  const handleClearFilters = () => {
    setPendingFilters({});
    setFilters({});
    setPage(1);
  };

  const handleCreateTask = () => {
    if (selectedIds.length === 0) {
      appToast.info("Select at least one contact to create a task");
      return;
    }

    if (selectedIds.length > 50) {
      appToast.info("You can create tasks for up to 50 contacts at a time");
      return;
    }

    const selectedContacts = (data?.items ?? []).filter((contact) => selectedIds.includes(contact.id));

    if (selectedContacts.length === 0) {
      appToast.error("Selected contacts were not found");
      return;
    }

    setTaskCreateContacts(
      selectedContacts.slice(0, 50).map((contact) => ({
        id: contact.id,
        name: getTaskContactName(contact),
        description: formatContactTaskDescription(contact),
      })),
    );
    setTaskCreateInitialValues({
      title: formatBulkContactTaskTitle(selectedContacts),
      description: selectedContacts.length === 1 ? formatContactTaskDescription(selectedContacts[0]!) : "",
      assignedTo: "",
      priority: "medium",
      startDate: "",
      startTime: "",
      endDate: "",
      endTime: "",
      dueDate: "",
      estimatedTime: "",
    });
    setShowTaskCreate(true);
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const [isTabletOrLarger, setIsTabletOrLarger] = useState(() => window.innerWidth >= 768);
  useEffect(() => {
    const handler = () => setIsTabletOrLarger(window.innerWidth >= 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  const baseColumns = useMemo<CommonColumnConfig[]>(() => {
    const dataColumns: CommonColumnConfig[] = [
      {
        field: "name",
        headerName: "Name",
        visible: true,
        minWidth: 180,
        cellRenderer: (params: { data?: FileContactTableRow; value?: string }) => {
          const contactName = params.value || params.data?.name || "-";
          if (!params.data?.id) return contactName;

          return (
            <div className="flex h-full min-h-0 min-w-0 items-center">
              <button
                type="button"
                onClick={() => {
                  navigate(`/sales-imports/${importFileId}/contacts/${params.data!.id}`, {
                    state: {
                      from: detailBackPath,
                      contact: params.data,
                      importFile: data?.importFile,
                    },
                  });
                }}
                className="block min-w-0 truncate text-left font-medium text-brand-600 hover:underline dark:text-brand-400"
                title={contactName}
                data-no-row-click="true"
              >
                {contactName}
              </button>
            </div>
          );
        },
      },
      { field: "company_name", headerName: "Company", visible: true, minWidth: 180 },
      { field: "designation", headerName: "Designation", visible: true, minWidth: 160 },
      {
        field: "email",
        headerName: "Email",
        visible: true,
        minWidth: 220,
        valueFormatter: (params) => (Array.isArray(params.value) ? params.value.join(", ") : "-"),
      },
      {
        field: "phone_no",
        headerName: "Phone",
        visible: true,
        minWidth: 180,
        valueFormatter: (params) => (Array.isArray(params.value) ? params.value.join(", ") : "-"),
      },
      { field: "notes", headerName: "Notes", visible: true, minWidth: 220 },
      { field: "city", headerName: "City", visible: true, minWidth: 140 },
      { field: "state", headerName: "State", visible: true, minWidth: 140 },
      { field: "pin", headerName: "Pin", visible: true, minWidth: 120 },
      {
        field: "status",
        headerName: "Status",
        visible: true,
        minWidth: 140,
        // pinned: isTabletOrLarger ? "right" : undefined,
        cellRenderer: (params: { value?: string | null }) => <StatusBadge value={params.value} />,
      },
    ];
    const actionColumn: CommonColumnConfig = {
      field: "actions",
      headerName: "Actions",
      visible: true,
      minWidth: 130,
      pinned: "right",
      disableRowClick: true,
      cellRenderer: (params: { data?: FileContactTableRow }) => (
        <div className="flex h-full items-center gap-1.5" data-no-row-click="true">
          <span
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-emerald-600 dark:border-neutral-700 dark:text-emerald-400"
            title={params.data?.is_transferred_to_lead ? "Transferred to lead" : "Pending"}
            aria-label={params.data?.is_transferred_to_lead ? "Transferred to lead" : "Pending"}
          >
            {params.data?.is_transferred_to_lead ? <Check className="h-3.5 w-3.5" /> : null}
          </span>
          <button
            type="button"
            data-no-row-click="true"
            onClick={() => setSelectedContact(params.data ?? null)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            title="Follow up"
            aria-label="Follow up"
          >
            <CalendarDays className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            data-no-row-click="true"
            onClick={() => setEditContact(params.data ?? null)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            title="Edit"
            aria-label="Edit"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    };
    const standardOrder = data?.fields?.standard ?? [];
    const orderIndex = new Map(standardOrder.map((field, index) => [field, index]));

    return [
      actionColumn,
      ...dataColumns.sort(
        (left, right) =>
          (orderIndex.get(left.field) ?? Number.MAX_SAFE_INTEGER) -
          (orderIndex.get(right.field) ?? Number.MAX_SAFE_INTEGER),
      ),
    ];
  }, [data?.fields?.standard, data?.importFile, detailBackPath, importFileId, isTabletOrLarger, navigate]);
  const tableRows = useMemo<FileContactTableRow[]>(
    () =>
      (data?.items ?? []).map((item) => {
        const flattenedMetadata = flattenMetadata(item.metadata ?? {});
        const metadataFields = Object.fromEntries(
          Object.entries(flattenedMetadata).map(([key, value]) => [
            toMetadataFieldName(key),
            formatMetadataCellValue(value),
          ]),
        );

        return {
          ...metadataFields,
          ...item,
        };
      }),
    [data?.items],
  );
  const dynamicMetadataColumns = useMemo<CommonColumnConfig[]>(() => {
    const discoveredKeys = new Map<string, string>();

    (data?.fields?.metadata ?? []).forEach((key) => {
      if (HIDDEN_METADATA_COLUMNS.has(key)) return;
      if (key && !discoveredKeys.has(key)) {
        discoveredKeys.set(key, toMetadataFieldName(key));
      }
    });

    tableRows.forEach((row) => {
      Object.keys(flattenMetadata(row.metadata ?? {})).forEach((key) => {
        if (HIDDEN_METADATA_COLUMNS.has(key)) return;
        if (!discoveredKeys.has(key)) {
          discoveredKeys.set(key, toMetadataFieldName(key));
        }
      });
    });

    return Array.from(discoveredKeys.entries()).map(([metadataKey, field]) => ({
      field,
      headerName: formatLabel(metadataKey),
      visible: true,
      minWidth: 180,
      valueFormatter: (params) => {
        if (typeof params.value === "string" && params.value.trim()) {
          return params.value;
        }

        return "-";
      },
    }));
  }, [data?.fields?.metadata, tableRows]);
  const defaultColumns = useMemo<CommonColumnConfig[]>(
    () => [...baseColumns, ...dynamicMetadataColumns],
    [baseColumns, dynamicMetadataColumns],
  );
  // Stores field order + visibility; rebuilt whenever defaultColumns stabilise or saved order changes
  const [columnPreferences, setColumnPreferences] = useState<{ field: string; visible: boolean }[]>([]);
  // Tracks whether a drag-reorder is in flight so we skip state updates that would remount the grid
  const isDraggingRef = useRef(false);

  const defaultColumnsKey = defaultColumns.map((c) => c.field).join(",");
  useEffect(() => {
    if (defaultColumns.length === 0) return;

    const savedOrder = loadSavedColumnOrder(importFileId);
    const byField = new Map(defaultColumns.map((c) => [c.field, c]));

    if (savedOrder.length === 0) {
      // No saved order — use defaultColumns as-is, but preserve any existing visibility overrides
      setColumnPreferences((prev) => {
        const visMap = new Map(prev.map((p) => [p.field, p.visible]));
        return defaultColumns.map((c) => ({ field: c.field, visible: visMap.get(c.field) ?? c.visible }));
      });
      return;
    }

    // Merge: saved order first (filtered to known fields), then any new columns not yet in saved order
    setColumnPreferences((prev) => {
      const visMap = new Map(prev.map((p) => [p.field, p.visible]));
      return [
        ...savedOrder
          .filter((f) => byField.has(f))
          .map((f) => ({ field: f, visible: visMap.get(f) ?? byField.get(f)!.visible })),
        ...defaultColumns
          .filter((c) => !savedOrder.includes(c.field))
          .map((c) => ({ field: c.field, visible: visMap.get(c.field) ?? c.visible })),
      ];
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultColumnsKey, importFileId]);

  const columns = useMemo(() => {
    if (columnPreferences.length === 0) return defaultColumns;
    const byField = new Map(defaultColumns.map((c) => [c.field, c]));
    return [
      ...columnPreferences
        .filter((p) => byField.has(p.field))
        .map((p) => ({ ...byField.get(p.field)!, visible: p.visible })),
      ...defaultColumns.filter((c) => !columnPreferences.some((p) => p.field === c.field)),
    ];
  }, [columnPreferences, defaultColumns]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <CommonFilterPanel
        open={showFilterPanel}
        onClose={() => setShowFilterPanel(false)}
        filterFields={FILE_CONTACT_FILTER_FIELDS}
        filters={pendingFilters}
        onFiltersChange={setPendingFilters}
        onApplyFilters={handleApplyFilters}
        onClearFilters={handleClearFilters}
        entityKey="salesImportFileContacts"
        title="Filter Contacts"
      />
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-brand-50 p-3 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {data?.importFile?.name || "Import File"}
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Review imported contacts, open full contact details, and send selected rows to leads.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAnalytics((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                showAnalytics
                  ? "border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-300"
                  : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800"
              }`}
            >
              <BarChart2 className="h-4 w-4" />
              <span className="hidden sm:inline">Analytics</span>
              <span
                className={`h-2 w-2 rounded-full transition-colors ${
                  showAnalytics ? "bg-brand-500" : "bg-neutral-300 dark:bg-neutral-600"
                }`}
              />
            </button>
            <CommonToolbar
              search={search}
              onSearchChange={(v) => { setSearch(v); setPage(1); }}
              placeholder="Search contacts"
              actions={[
                {
                  key: "create-task",
                  label: "Create Task",
                  icon: <Plus className="h-4 w-4" />,
                  variant: "secondary",
                  disabled: selectedIds.length === 0 || selectedIds.length > 50,
                  onClick: handleCreateTask,
                  show: canShowCreateTask,
                },
                {
                  key: "transfer",
                  label: `Transfer to Lead${selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}`,
                  icon: <Send className="h-4 w-4" />,
                  variant: "primary",
                  disabled: selectedIds.length === 0 || isTransferring,
                  onClick: () => transferToLead({ contactIds: selectedIds, contactType: "file_contact" }, { onSuccess: clearSelection }),
                },
                {
                  key: "filter",
                  label: activeFilterCount > 0 ? `Filter (${activeFilterCount})` : "Filter",
                  icon: <FilterIcon className="h-4 w-4" />,
                  variant: "outline",
                  onClick: () => setShowFilterPanel(true),
                },
              ]}
            />
          </div>
        </div>
      </div>

      {/* ── File Analytics ── */}
      {showAnalytics && <FileAnalyticsSection analytics={analyticsData?.analytics} isLoading={isAnalyticsLoading} />}

      <div className="min-h-0 flex-1">
        <CommonDataView
          className="flex h-full min-h-0 flex-col"
          data={tableRows}
          loading={isLoading}
          entityKey="salesImportFileContacts"
          entityLabel="File Contact"
          columns={columns}
          defaultColumns={defaultColumns}
          selectedView="table"
          page={page}
          pageSize={pageSize}
          total={data?.pagination?.total ?? 0}
          totalPages={data?.pagination?.totalPages ?? 1}
          onPageChange={(nextPage, nextPageSize) => {
            setPage(nextPage);
            setPageSize(nextPageSize);
          }}
          filters={{}}
          onFiltersChange={() => undefined}
          columnStorageKey={getColumnStorageKey(importFileId)}
          onColumnsChange={(updated) => {
            // During a drag, CommonTable already persists the new order to localStorage via onColumnMoved.
            // Updating React state here would change the `columns` prop → grid key → remount mid-drag (jank).
            // We only update state when the change is NOT from a drag (e.g. column selector visibility toggle).
            if (isDraggingRef.current) return;
            setColumnPreferences(updated.map((c) => ({ field: c.field, visible: c.visible })));
          }}
          onResetColumns={() => {
            localStorage.removeItem(`${getColumnStorageKey(importFileId)}_columnOrder`);
            localStorage.removeItem(`${getColumnStorageKey(importFileId)}_columnWidths`);
            setColumnPreferences(defaultColumns.map((c) => ({ field: c.field, visible: c.visible })));
          }}
          onColumnDragStarted={() => { isDraggingRef.current = true; }}
          onColumnDragStopped={() => {
            isDraggingRef.current = false;
            // After drag ends, read the persisted order from localStorage and sync React state
            const savedOrder = loadSavedColumnOrder(importFileId);
            if (savedOrder.length === 0) return;
            const byField = new Map(defaultColumns.map((c) => [c.field, c]));
            setColumnPreferences((prev) => {
              const visMap = new Map(prev.map((p) => [p.field, p.visible]));
              return [
                ...savedOrder
                  .filter((f) => byField.has(f))
                  .map((f) => ({ field: f, visible: visMap.get(f) ?? byField.get(f)!.visible })),
                ...defaultColumns
                  .filter((c) => !savedOrder.includes(c.field))
                  .map((c) => ({ field: c.field, visible: visMap.get(c.field) ?? c.visible })),
              ];
            });
          }}
          getRowId={(row: FileContactTableRow) => row.id}
          onSelectionChanged={(ids) => setSelectedIds(ids)}
          key={tableKey}
        />
      </div>

      <ContactFollowUpPanel
        open={Boolean(selectedContact)}
        onClose={() => setSelectedContact(null)}
        contactId={selectedContact?.id}
        contactType="file_contact"
        allowedStatuses={FILE_CONTACT_ALLOWED_STATUSES}
        initialValues={
          selectedContact
            ? {
                status: toFollowUpStatus(selectedContact.status),
              }
            : undefined
        }
      />

      <ContactTaskCreateDrawer
        open={showTaskCreate}
        initialValues={taskCreateInitialValues}
        contacts={taskCreateContacts}
        onClose={() => {
          setShowTaskCreate(false);
          setTaskCreateContacts([]);
          clearSelection();
        }}
      />

      <EditFileContactDrawer
        open={Boolean(editContact)}
        contact={editContact}
        onClose={() => setEditContact(null)}
      />
    </div>
  );
};

export default ImportFileDetailPage;
