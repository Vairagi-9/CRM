import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Columns2, Columns3, Filter, LayoutGrid, List, MoreVertical, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import Button from "@/components/common/Button";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import ModuleViewToggle from "@/components/common/ModuleViewToggle";
import CommonDataView from "@/components/core/table/CommonDataView";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import ContactFollowUpPanel from "@/components/core/contact/ContactFollowUpPanel";
import CommonToolbar from "@/components/core/table/CommonToolbar";
import CommonFilterPanel, { type FilterFieldConfig, type FilterValues } from "@/components/core/table/CommonFilterPanel";
import { loadSalesUserOptions, useLeadsQuery, useUpdateLeadMutation, useDeleteLeadsMutation, type LeadItem, type LeadsFilters } from "@/services/operations/salesImport/api";
import type { Option } from "@/components/common/AsyncSelect";
import { getIndianStateOptions } from "@/utils/indianStates";
import LeadsBoardView from "./LeadsBoardView";
import AsyncSelect from "@/components/common/AsyncSelect";
import { useGetUsersQuery } from "@/services/operations/userAPI";
import { getCompanyOptions } from "@/services/operations/company/api";
import SidePanel from "@/components/common/SidePanel";
import ContactFormPanel from "@/components/core/contact/ContactFormPanel";
import { useTransferContactToLeadMutation } from "@/services/operations/contactAPI";
import { useAppSelector } from "@/store/hooks";
const LEADS_VIEW_STORAGE_KEY = "sales-leads-view-preference";
const LEADS_ENTITY_KEY = "salesLeads";
const getColumnsKey = (entity: string) => `${entity}TableColumns`;
const getOrderKey = (entity: string) => `${entity}TableColumnOrder`;

const getInitialLeadsView = (): "list" | "card" | "board" => {
  if (typeof window === "undefined") {
    return "list";
  }

  if (window.innerWidth < 768) {
    return "card";
  }

  const storedView = window.localStorage.getItem(LEADS_VIEW_STORAGE_KEY);
  if (storedView === "list" || storedView === "card" || storedView === "board") {
    return storedView;
  }

  return "list";
};

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "new", label: "New" },
  { value: "tellicalling", label: "Tellicalling" },
  { value: "follow_up", label: "Follow Up" },
  { value: "technical_offer", label: "Technical Offer" },
  { value: "commercial_offer", label: "Commercial Offer" },
  { value: "negotiation", label: "Negotiation" },
  { value: "converted", label: "Converted" },
  { value: "hold", label: "Hold" },
  { value: "cancelled", label: "Cancelled" },
];

const CONTACT_TYPE_OPTIONS = [
  { value: "", label: "All" },
  { value: "file_contact", label: "File Import Contact" },
  { value: "organization", label: "Organization Contact" },
  { value: "my_contact", label: "My Contact" },
];

const ASSIGNED_TO_ME_OPTIONS = [
  { value: "", label: "All" },
  { value: "true", label: "Assigned to me" },
];

const CREATED_BY_ME_OPTIONS = [
  { value: "", label: "All" },
  { value: "true", label: "Created by me" },
];

const ACCESSIBLE_TO_ME_OPTIONS = [
  { value: "", label: "All" },
  { value: "true", label: "Accessible to me" },
];

const PRIORITY_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All" },
  { value: "low", label: "New" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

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
  return "New";
};

const getPriorityBadgeClass = (value: unknown) => {
  const normalized = String(value || "").toLowerCase();
  return PRIORITY_BADGE[normalized] ?? PRIORITY_BADGE.new;
};

// ── Default columns (module-level so getStoredLeadColumns can reference them) ──

const defaultLeadColumns: CommonColumnConfig[] = [
  { field: "contact_name", headerName: "Name", visible: true, minWidth: 180 },
  { field: "company_name", headerName: "Company", visible: true, minWidth: 180 },
  { field: "designation", headerName: "Designation", visible: true, minWidth: 160 },
  {
    field: "email",
    headerName: "Email",
    visible: true,
    minWidth: 220,
    valueFormatter: (params: { value?: unknown }) => (Array.isArray(params.value) ? (params.value as string[]).join(", ") : "-"),
  },
  {
    field: "phone_no",
    headerName: "Phone",
    visible: true,
    minWidth: 180,
    valueFormatter: (params: { value?: unknown }) => (Array.isArray(params.value) ? (params.value as string[]).join(", ") : "-"),
  },
  { field: "status", headerName: "Status", visible: true, minWidth: 140 },
  { field: "priority", headerName: "Priority", visible: true, minWidth: 120 },
  {
    field: "created_at",
    headerName: "Created At",
    visible: true,
    minWidth: 180,
    valueFormatter: (params: { value?: unknown }) =>
      params.value ? new Date(params.value as string).toLocaleString() : "-",
  },
  { field: "action", headerName: "Action", visible: true, minWidth: 200, disableRowClick: true },
  { field: "follow_up_action", headerName: "Follow Up", visible: true, minWidth: 140, disableRowClick: true },
];

const getStoredLeadColumns = (): CommonColumnConfig[] => {
  if (typeof window === "undefined") return [...defaultLeadColumns];

  let result: CommonColumnConfig[] = [...defaultLeadColumns];

  const saved = localStorage.getItem(getColumnsKey(LEADS_ENTITY_KEY));
  if (saved) {
    try {
      const parsed: { field: string; visible: boolean }[] = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.every((c) => c.field && typeof c.visible === "boolean")) {
        result = defaultLeadColumns.map((col) => {
          const match = parsed.find((c) => c.field === col.field);
          return match ? { ...col, visible: match.visible } : col;
        });
      }
    } catch { /* ignore */ }
  }

  const savedOrder = localStorage.getItem(getOrderKey(LEADS_ENTITY_KEY));
  if (savedOrder) {
    try {
      const order: string[] = JSON.parse(savedOrder);
      result = [...result].sort((a, b) => {
        const ai = order.indexOf(a.field);
        const bi = order.indexOf(b.field);
        if (ai === -1 && bi === -1) return 0;
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      });
    } catch { /* ignore */ }
  }

  return result;
};

const makeStaticLoader = (options: { value: string; label: string }[]) =>
  async (input: string) => {
    const lower = input.toLowerCase();
    return options.filter((o) => o.value && o.label.toLowerCase().includes(lower));
  };

const ACCESSIBILITY_OPTIONS: Option[] = [
  { value: "me", label: "Only Me" },
  { value: "all", label: "All" },
  { value: "selected", label: "Selected" },
];

const accessibilityLoader = async (input: string) => {
  const lower = input.toLowerCase();
  return ACCESSIBILITY_OPTIONS.filter((o) => o.label.toLowerCase().includes(lower));
};

type AccessibilityMode = "me" | "all" | "selected";

const getMode = (accessibility: string[]): AccessibilityMode => {
  if (accessibility.includes("all")) return "all";
  if (accessibility.includes("me") || accessibility.length === 0) return "me";
  return "selected";
};

const getLeadSourceContactType = (
  contactType: string | null | undefined,
): "organization" | "my_contact" => (
  contactType === "my_contact" ? "my_contact" : "organization"
);

// ── Edit Lead Panel ──────────────────────────────────────────────────────────

const EditLeadPanel = ({
  lead,
  onClose,
}: {
  lead: LeadItem;
  onClose: (mutated?: boolean) => void;
}) => {
  const { mutate: updateLead, isPending } = useUpdateLeadMutation();
  const [description, setDescription] = useState(lead.description ?? "");

  const handleSave = () => {
    updateLead(
      { id: lead.id, description: description.trim() },
      { onSuccess: () => onClose(true) },
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Description</label>
        <textarea
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add a description..."
          className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-800 placeholder-neutral-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:placeholder-neutral-500"
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-700">
        <button
          type="button"
          onClick={() => onClose()}
          className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {isPending ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
};

// ── Accessibility Panel ───────────────────────────────────────────────────────

const LeadAccessibilityPanel = ({
  lead,
  onClose,
}: {
  lead: LeadItem;
  onClose: () => void;
}) => {
  const { mutate: updateLead, isPending } = useUpdateLeadMutation();
  const { data: usersData } = useGetUsersQuery({ limit: 100, department: "sales" });

  const allUsers = usersData?.data ?? [];
  const userOptions: Option[] = allUsers.map((u) => ({
    value: u.id,
    label: u.fullName || `${u.firstName} ${u.lastName}`,
  }));

  const accessibility = lead.accessibility ?? ["me"];
  const initialMode = getMode(accessibility);

  const [mode, setMode] = useState<AccessibilityMode>(initialMode);
  const [selectedUsers, setSelectedUsers] = useState<Option[]>([]);
  const [usersInitialized, setUsersInitialized] = useState(false);

  // Once userOptions are loaded, hydrate selectedUsers from the lead's accessibility IDs
  if (!usersInitialized && userOptions.length > 0 && initialMode === "selected") {
    const preselected = userOptions.filter((o) => accessibility.includes(o.value));
    if (preselected.length > 0) {
      setSelectedUsers(preselected);
    }
    setUsersInitialized(true);
  }

  const handleSave = () => {
    let accessibility: string[];
    if (mode === "me") accessibility = ["me"];
    else if (mode === "all") accessibility = ["all"];
    else accessibility = ["selected", ...selectedUsers.map((u) => u.value)];
    updateLead({ id: lead.id, accessibility }, { onSuccess: onClose });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Who can access this lead?</p>
        <AsyncSelect
          loadOptions={accessibilityLoader}
          value={ACCESSIBILITY_OPTIONS.find((o) => o.value === mode) ?? ACCESSIBILITY_OPTIONS[0]}
          onChange={(v) => {
            const opt = v as Option | null;
            if (opt) setMode(opt.value as AccessibilityMode);
          }}
          isClearable={false}
          placeholder="Select accessibility"
        />
      </div>

      {mode === "selected" && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Select users</p>
          <AsyncSelect
            loadOptions={loadSalesUserOptions}
            isMulti
            value={selectedUsers}
            onChange={(v) => setSelectedUsers((v as Option[]) ?? [])}
            placeholder="Search and select users..."
            isClearable={false}
          />
          
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-700">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending || (mode === "selected" && selectedUsers.length === 0)}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {isPending ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
};

const LeadsPage = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [search, setSearch] = useState("");
  const [draftSearch, setDraftSearch] = useState("");
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);
  const [accessibilityLead, setAccessibilityLead] = useState<LeadItem | null>(null);
  const [editLead, setEditLead] = useState<LeadItem | null>(null);
  const [deleteLead, setDeleteLead] = useState<LeadItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [view, setView] = useState<"list" | "card" | "board">(getInitialLeadsView);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState<FilterValues>({});
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [createLeadOpen, setCreateLeadOpen] = useState(false);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);
  const columnPanelRef = useRef<{ openPanel: () => void; clearSelection: () => void }>(null);

  const permissions = useAppSelector((state) => state.auth.permissions ?? state.auth.user?.permissions ?? []);
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const canReadAllLeads =
    permissions.includes("*") ||
    permissions.includes("lead:read:all") ||
    permissions.includes("lead:manage");
  const canDeleteLead = permissions.includes("contact:or:delete");
  const canDeleteLeadRef = useRef(canDeleteLead);
  canDeleteLeadRef.current = canDeleteLead;

  const { mutate: deleteleads, isPending: isDeleting } = useDeleteLeadsMutation();
  const { mutate: transferToLead } = useTransferContactToLeadMutation();

  const shouldFetchLeadList = view !== "board";

  // ── Fetch sales users for resolving user names ↔ IDs in filters ──
  const { data: salesUsersData } = useGetUsersQuery({ limit: 100, department: "sales" });
  const salesUsers = salesUsersData?.data ?? [];

  // Name-based loader: returns { value: name, label: name } so saved filters
  // store human-readable names instead of opaque UUIDs.
  const loadSalesUserNameOptions = useCallback(
    async (inputValue: string) => {
      const options = await loadSalesUserOptions(inputValue);
      return options.map((o) => ({ value: o.label, label: o.label }));
    },
    [],
  );

  // Company name-based loader: same pattern.
  const loadCompanyNameOptions = useCallback(
    async (inputValue: string) => {
      const options = await getCompanyOptions(inputValue);
      return options.map((o) => ({ value: o.label, label: o.label }));
    },
    [],
  );

  // Resolve a display name back to a user UUID using the loaded sales users.
  const resolveUserIdByName = useCallback(
    (name: string | undefined) => {
      if (!name) return undefined;
      const user = salesUsers.find(
        (u) => (u.fullName || `${u.firstName} ${u.lastName}`) === name || u.email === name,
      );
      return user?.id;
    },
    [salesUsers],
  );

  // ── Migrate previously-saved filters that stored raw IDs ──
  useEffect(() => {
    if (typeof window === "undefined" || salesUsers.length === 0) return;

    const storageKey = `leadsTableFilters_saved`;
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return;

    try {
      const parsed = JSON.parse(saved) as Array<{ name: string; filters?: FilterValues }>;
      let changed = false;

      const nextSaved = parsed.map((entry) => {
        const f = { ...(entry.filters ?? {}) };

        // Migrate assigned_to (UUID) → assigned_to_name (display name)
        if (f.assigned_to && !f.assigned_to_name) {
          const user = salesUsers.find((u) => u.id === f.assigned_to);
          const label = user?.fullName?.trim() || user?.email;
          if (label) {
            f.assigned_to_name = label;
            delete f.assigned_to;
            changed = true;
          }
        }

        // Migrate created_by (UUID) → created_by_name (display name)
        if (f.created_by && !f.created_by_name) {
          const user = salesUsers.find((u) => u.id === f.created_by);
          const label = user?.fullName?.trim() || user?.email;
          if (label) {
            f.created_by_name = label;
            delete f.created_by;
            changed = true;
          }
        }

        // Migrate accessible_to_user_id (UUID) → accessible_to_user_id_name
        if (f.accessible_to_user_id && !f.accessible_to_user_id_name) {
          const user = salesUsers.find((u) => u.id === f.accessible_to_user_id);
          const label = user?.fullName?.trim() || user?.email;
          if (label) {
            f.accessible_to_user_id_name = label;
            delete f.accessible_to_user_id;
            changed = true;
          }
        }

        // Migrate company_id (UUID) → company_name
        // (company_name values are already readable, so no lookup needed —
        //  we just drop the UUID key if a name doesn't already exist.)
        if (f.company_id && !f.company_name) {
          // We can't resolve the company name without an async call,
          // so just remove the stale UUID entry.
          delete f.company_id;
          changed = true;
        }

        return { ...entry, filters: f };
      });

      if (changed) {
        window.localStorage.setItem(storageKey, JSON.stringify(nextSaved));
      }
    } catch {
      // Ignore invalid saved filter payloads.
    }
  }, [salesUsers]);

  const leadFilterFields = useMemo<FilterFieldConfig[]>(() => {
    const ownershipFields: FilterFieldConfig[] = canReadAllLeads
      ? [
          { key: "assigned_to_name", label: "Assigned To", placeholder: "Search sales users...", asyncLoadOptions: loadSalesUserNameOptions },
          { key: "created_by_name", label: "Created By", placeholder: "Search sales users...", asyncLoadOptions: loadSalesUserNameOptions },
          { key: "accessible_to_user_id_name", label: "Accessible To", placeholder: "Search sales users...", asyncLoadOptions: loadSalesUserNameOptions },
        ]
      : [
          { key: "assigned_to_me", label: "Assigned To", asyncLoadOptions: makeStaticLoader(ASSIGNED_TO_ME_OPTIONS) },
          { key: "created_by_me", label: "Created By", asyncLoadOptions: makeStaticLoader(CREATED_BY_ME_OPTIONS) },
          { key: "accessible_to_me", label: "Accessible To", asyncLoadOptions: makeStaticLoader(ACCESSIBLE_TO_ME_OPTIONS) },
        ];

    return [
      { key: "status", label: "Status", asyncLoadOptions: makeStaticLoader(STATUS_OPTIONS) },
      ...ownershipFields,
      { key: "priority", label: "Priority", asyncLoadOptions: makeStaticLoader(PRIORITY_OPTIONS) },
      { key: "contact_type", label: "Contact Type", asyncLoadOptions: makeStaticLoader(CONTACT_TYPE_OPTIONS) },
      { key: "company_name", label: "Company Name", placeholder: "Search companies...", asyncLoadOptions: loadCompanyNameOptions },
      { key: "city", label: "City", type: "text", placeholder: "Search city..." },
      { key: "state", label: "State", asyncLoadOptions: getIndianStateOptions },
      { key: "created_at", label: "Created At", type: "date" },
    ];
  }, [canReadAllLeads, loadSalesUserNameOptions, loadCompanyNameOptions]);

  // Build API-compatible filters: resolve name-based keys back to UUID-based
  // keys expected by the backend, and strip internal-only shortcut keys.
  const normalizedFilters = useMemo(() => {
    const result: Record<string, string> = {};

    for (const [key, value] of Object.entries(filters)) {
      if (!value) continue;
      // Skip internal shortcut keys (they're handled separately below)
      if (key === "assigned_to_me" || key === "created_by_me" || key === "accessible_to_me") continue;

      // Resolve name-based filter keys back to UUID-based API params
      if (key === "assigned_to_name") {
        const userId = resolveUserIdByName(value);
        if (userId) result.assigned_to = userId;
        continue;
      }
      if (key === "created_by_name") {
        const userId = resolveUserIdByName(value);
        if (userId) result.created_by = userId;
        continue;
      }
      if (key === "accessible_to_user_id_name") {
        const userId = resolveUserIdByName(value);
        if (userId) result.accessible_to_user_id = userId;
        continue;
      }

      // All other keys pass through as-is (status, priority, company_name, etc.)
      result[key] = value;
    }

    return result;
  }, [filters, resolveUserIdByName]);

  const assignedToMe = filters.assigned_to_me === "true";
  const assignedToMeFilter =
    assignedToMe && currentUserId ? { assigned_to: currentUserId } : {};
  const createdByMe = filters.created_by_me === "true";
  const createdByMeFilter =
    createdByMe && currentUserId ? { created_by: currentUserId } : {};
  const accessibleToMe = filters.accessible_to_me === "true";
  const accessibleToMeFilter =
    accessibleToMe && currentUserId ? { accessible_to_user_id: currentUserId } : {};

  const queryFilters: LeadsFilters = {
    page,
    limit: pageSize,
    search,
    ...normalizedFilters,
    ...assignedToMeFilter,
    ...createdByMeFilter,
    ...accessibleToMeFilter,
  };

  const { data, isLoading } = useLeadsQuery(queryFilters, {
    enabled: shouldFetchLeadList,
  });

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const viewTabs = useMemo(
    () => [
      { key: "list" as const,  label: "", icon: <List className="h-4 w-4 shrink-0" /> },
      { key: "card" as const,  label: "", icon: <LayoutGrid className="h-4 w-4 shrink-0" /> },
      { key: "board" as const, label: "", icon: <Columns3 className="h-4 w-4 shrink-0" /> },
    ],
    [],
  );

  const [columns, setColumns] = useState<CommonColumnConfig[]>(() => {
    const stored = getStoredLeadColumns();
    // Re-attach cellRenderers (they can't be serialised to localStorage)
    return stored.map((col) => {
      if (col.field === "status") {
        return {
          ...col,
          cellRenderer: (params: { value?: string | null }) => {
            const status = String(params.value || "new");
            const colorMap: Record<string, string> = {
              new: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
              tellicalling: "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
              follow_up: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-300",
              technical_offer: "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300",
              commercial_offer: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
              negotiation: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
              converted: "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300",
              hold: "bg-neutral-100 text-neutral-600 dark:bg-neutral-700/20 dark:text-neutral-300",
              cancelled: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
            };
            const cls = colorMap[status] ?? "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200";
            return (
              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${cls}`}>
                {status.replace(/_/g, " ")}
              </span>
            );
          },
        };
      }
      if (col.field === "priority") {
        return {
          ...col,
          cellRenderer: (params: { value?: string }) => {
            const label = getPriorityLabel(params.value);
            const cls = getPriorityBadgeClass(params.value);
            return <span className={cls}>{label}</span>;
          },
        };
      }
      if (col.field === "action") {
        return {
          ...col,
          cellRenderer: (params: { data?: LeadItem }) => (
            <div className="flex h-full w-full items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setEditLead(params.data ?? null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-700/40 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Lead
              </button>
              <button
                type="button"
                onClick={() => setAccessibilityLead(params.data ?? null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                <Settings2 className="h-3.5 w-3.5" />
                Access
              </button>
              {canDeleteLeadRef.current && (
                <button
                  type="button"
                  onClick={() => setDeleteLead(params.data ?? null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-700/40 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>
          ),
        };
      }
      if (col.field === "follow_up_action") {
        return {
          ...col,
          cellRenderer: (params: { data?: LeadItem }) => (
            <div className="flex h-full w-full items-center justify-center" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                data-no-row-click="true"
                onClick={() => setSelectedLead(params.data ?? null)}
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          ),
        };
      }
      return col;
    });
  });

  const handleColumnsChange = useCallback((next: CommonColumnConfig[]) => {
    setColumns(next);
    localStorage.setItem(
      getColumnsKey(LEADS_ENTITY_KEY),
      JSON.stringify(next.map(({ field, visible }) => ({ field, visible }))),
    );
    localStorage.setItem(
      getOrderKey(LEADS_ENTITY_KEY),
      JSON.stringify(next.map(({ field }) => field)),
    );
  }, []);

  const handleResetColumns = useCallback(() => {
    localStorage.removeItem(getColumnsKey(LEADS_ENTITY_KEY));
    localStorage.removeItem(getOrderKey(LEADS_ENTITY_KEY));
    setColumns(getStoredLeadColumns());
  }, []);

  const followUpInitialValues = useMemo(
    () =>
      selectedLead
        ? { status: (selectedLead.status as any) ?? "new" }
        : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedLead?.id, selectedLead?.status],
  );

  const handleViewChange = (nextView: "list" | "card" | "board") => {
    setView(nextView);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LEADS_VIEW_STORAGE_KEY, nextView);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="rounded-2xl border border-neutral-200 bg-white p-2 dark:border-neutral-700 dark:bg-neutral-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            {/* <div className="rounded-2xl bg-brand-50 p-3 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Leads
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                All contacts transferred from imported files.
              </p>
            </div> */}
          </div>

          <div className="flex w-full items-center justify-between gap-2">
            {/* Search — always visible, grows to fill left side */}
            <CommonToolbar
              search={draftSearch}
              onSearchChange={(v) => {
                setDraftSearch(v);
                setPage(1);
                setSearch(v.trim());
              }}
              placeholder="Search leads"
              actions={[]}
            />

            {/* Desktop: filter + toggle visible inline */}
            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setCreateLeadOpen(true)}
                className="shrink-0 gap-2 whitespace-nowrap px-[14px] py-[11px] lg:py-[9px]"
              >
                <Plus className="h-4 w-4" />
                Create Lead
              </Button>
              <CommonToolbar
                actions={[
                  ...(canDeleteLead && selectedIds.length > 0
                    ? [{
                        key: "delete",
                        label: `Delete (${selectedIds.length})`,
                        icon: <Trash2 className="h-4 w-4" />,
                        variant: "danger" as const,
                        onClick: () => setShowBulkDeleteConfirm(true),
                      }]
                    : []),
                  {
                    key: "filter",
                    label: activeFilterCount > 0 ? `Filters (${activeFilterCount})` : "Filters",
                    icon: <Filter className="h-4 w-4" />,
                    onClick: () => setFilterOpen(true),
                    variant: "outline" as const,
                  },
                ]}
              />
              {view === "list" && (
                <button
                  type="button"
                  onClick={() => columnPanelRef.current?.openPanel()}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  <Columns2 className="h-4 w-4" />
                  Columns
                </button>
              )}
              <ModuleViewToggle options={viewTabs} value={view} onChange={handleViewChange} />
            </div>

            {/* Mobile: three-dots button */}
            <div className="relative sm:hidden">
              <button
                ref={mobileMenuBtnRef}
                type="button"
                onClick={() => setShowMobileMenu((v) => !v)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800"
                aria-label="More options"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {showMobileMenu && createPortal(
                <div
                  className="fixed inset-0 z-[100]"
                  onClick={() => setShowMobileMenu(false)}
                >
                  <div
                    className="absolute right-4 top-[var(--menu-top)] z-[101] min-w-[200px] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-700 dark:bg-neutral-900"
                    style={{
                      top: (mobileMenuBtnRef.current?.getBoundingClientRect().bottom ?? 0) + 8,
                      right: window.innerWidth - (mobileMenuBtnRef.current?.getBoundingClientRect().right ?? 0),
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Filter option */}
                    <button
                      type="button"
                      onClick={() => { setFilterOpen(true); setShowMobileMenu(false); }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      <Filter className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
                      <span>
                        {activeFilterCount > 0 ? `Filters (${activeFilterCount})` : "Filters"}
                      </span>
                    </button>

                    <div className="mx-4 border-t border-neutral-100 dark:border-neutral-800" />

                    {/* Columns option — list view only */}
                    {view === "list" && (
                      <button
                        type="button"
                        onClick={() => { columnPanelRef.current?.openPanel(); setShowMobileMenu(false); }}
                        className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                      >
                        <Columns2 className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
                        <span>Columns</span>
                      </button>
                    )}

                    <div className="mx-4 border-t border-neutral-100 dark:border-neutral-800" />

                    {/* View toggle options */}
                    <div className="px-4 py-3">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                        View
                      </p>
                      <div className="flex flex-col gap-1">
                        {viewTabs.map((tab) => (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => { handleViewChange(tab.key); setShowMobileMenu(false); }}
                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                              view === tab.key
                                ? "bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
                                : "text-neutral-700 hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                            }`}
                          >
                            <span className="shrink-0">{tab.icon}</span>
                            <span className="capitalize">{tab.key}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>,
                document.body,
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {view === "board" ? (
          <LeadsBoardView
            search={search}
            filters={{
              ...normalizedFilters,
              ...assignedToMeFilter,
              ...createdByMeFilter,
              ...accessibleToMeFilter,
            }}
            onOpenFollowUp={setSelectedLead}
          />
        ) : (
          <CommonDataView
            key={`leads-${page}-${pageSize}-${search}-${JSON.stringify(filters)}-${refreshKey}`}
            className="flex h-full min-h-0 flex-col"
            data={data?.items ?? []}
            loading={isLoading}
            entityKey="salesLeads"
            entityLabel="Lead"
            columns={columns}
            defaultColumns={defaultLeadColumns}
            selectedView={view === "card" ? "cards" : "table"}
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
            getRowId={(row: LeadItem) => row.id}
            onSelectionChanged={setSelectedIds}
            tableRef={columnPanelRef}
            onColumnsChange={handleColumnsChange}
            onResetColumns={handleResetColumns}
            onRowClick={(row: LeadItem) =>
              navigate(`/leads/${row.id}`, {
                state: { lead: row, from: "/leads" },
              })
            }
          />
        )}
      </div>

      <CommonFilterPanel
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filterFields={leadFilterFields}
        filters={filters}
        onFiltersChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        onApplyFilters={() => setPage(1)}
        onClearFilters={() => {
          setFilters({});
          setPage(1);
        }}
        title="Filter Leads"
        entityKey="leads"
      />

      <ContactFollowUpPanel
        open={Boolean(selectedLead)}
        onClose={() => setSelectedLead(null)}
        contactId={selectedLead?.id}
        contactType="lead"
        initialValues={followUpInitialValues}
      />

      <SidePanel
        open={Boolean(accessibilityLead)}
        title={`Accessibility — ${accessibilityLead?.contact_name ?? "Lead"}`}
        onClose={() => setAccessibilityLead(null)}
      >
        {accessibilityLead && (
          <LeadAccessibilityPanel
            lead={accessibilityLead}
            onClose={() => setAccessibilityLead(null)}
          />
        )}
      </SidePanel>

      <SidePanel
        open={Boolean(editLead)}
        title={`Edit Lead — ${editLead?.contact_name ?? "Lead"}`}
        onClose={() => setEditLead(null)}
      >
        {editLead && (
          <EditLeadPanel
            key={editLead.id}
            lead={editLead}
            onClose={(mutated) => {
              setEditLead(null);
              if (mutated) setRefreshKey((k) => k + 1);
            }}
          />
        )}
      </SidePanel>

      {/* ── Delete Confirmation (per-row) ── */}
      {deleteLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">Delete Lead</h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              Are you sure you want to delete <span className="font-medium">{deleteLead.contact_name ?? "this lead"}</span>? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteLead(null)}
                className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() =>
                  deleteleads([deleteLead.id], {
                    onSuccess: () => {
                      setDeleteLead(null);
                      setRefreshKey((k) => k + 1);
                    },
                  })
                }
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Bulk Delete Confirmation ── */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">Delete Leads</h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              Are you sure you want to delete <span className="font-medium">{selectedIds.length} lead{selectedIds.length > 1 ? "s" : ""}</span>? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteConfirm(false)}
                className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() =>
                  deleteleads(selectedIds, {
                    onSuccess: () => {
                      setShowBulkDeleteConfirm(false);
                      setSelectedIds([]);
                      setRefreshKey((k) => k + 1);
                    },
                  })
                }
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ContactFormPanel
        open={createLeadOpen}
        onClose={() => setCreateLeadOpen(false)}
        onSuccess={({ id, contact_type }) => {
          if (!id) return;
          transferToLead(
            {
              contactIds: [id],
              contactType: getLeadSourceContactType(contact_type),
            },
            { onSuccess: () => setRefreshKey((k) => k + 1) },
          );
        }}
      />
    </div>
  );
};

export default LeadsPage;
