import { useState, useCallback, useRef, useMemo, useEffect, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDebounceValue } from "usehooks-ts";
import { createPortal } from "react-dom";
import {
  List,
  LayoutGrid,
  Search,
  FilterIcon,
  Columns2,
  MoreVertical,
} from "lucide-react";
import CommonTable, { type CommonColumnConfig } from "@/components/core/table/CommonTable";
import CommonCardList from "@/components/core/table/CommonCardList";
import CommonFilterPanel, { type FilterFieldConfig, type FilterValues, TODAY_INPUT_DATE } from "@/components/core/table/CommonFilterPanel";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import ModuleViewToggle from "@/components/common/ModuleViewToggle";
import { useGetMyFollowUpsQuery, type FollowUpItem } from "@/services/operations/followUp";
import { api } from "@/services/api";
import { userEndpoints } from "@/services/endpoints";

type SelectOption = { label: string; value: string };

// ─── Helpers ────────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<string, string> = {
  new: "bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30",
  tellicalling: "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-500/30",
  follow_up: "bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30",
  technical_offer: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30",
  commercial_offer: "bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  negotiation: "bg-violet-50 text-violet-700 ring-1 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30",
  converted: "bg-green-50 text-green-700 ring-1 ring-green-200 dark:bg-green-500/15 dark:text-green-300 dark:ring-green-500/30",
  cancelled: "bg-neutral-100 text-neutral-500 ring-1 ring-neutral-200 dark:bg-neutral-500/15 dark:text-neutral-400 dark:ring-neutral-500/30",
  hold: "bg-orange-50 text-orange-700 ring-1 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30",
};

const CONTACT_TYPE_STYLES: Record<string, string> = {
  my_contact: "bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30",
  organization: "bg-purple-50 text-purple-700 ring-1 ring-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:ring-purple-500/30",
  lead: "bg-green-50 text-green-700 ring-1 ring-green-200 dark:bg-green-500/15 dark:text-green-300 dark:ring-green-500/30",
  file_contact: "bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
};

const TYPE_STYLES: Record<string, string> = {
  call: "bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30",
  meeting: "bg-purple-50 text-purple-700 ring-1 ring-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:ring-purple-500/30",
  email: "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:ring-yellow-500/30",
  task: "bg-green-50 text-green-700 ring-1 ring-green-200 dark:bg-green-500/15 dark:text-green-300 dark:ring-green-500/30",
  chat: "bg-sky-50 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30",
  others: "bg-neutral-100 text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-500/15 dark:text-neutral-400 dark:ring-neutral-500/30",
};

function formatLabel(value: string | null | undefined) {
  if (!value) return "—";
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatContactTypeLabel(value: string | null | undefined) {
  if (!value) return "—";
  if (value === "lead") return "Lead Contact";
  if (value === "file_contact") return "File Import Contact";
  return formatLabel(value);
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const mapUserToOption = (user: any): SelectOption => ({
  label:
    user.fullName ||
    user.full_name ||
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.email ||
    "Unknown User",
  value: String(user.id),
});

const loadFollowUpUserOptions = async (inputValue = ""): Promise<SelectOption[]> => {
  const search = inputValue.trim();
  const searchParams = search.length >= 2 ? { search } : {};
  const [salesUsersResponse, superAdminResponse] = await Promise.all([
    api.get(userEndpoints.GET_USER_LIST, {
      params: { page: 1, limit: 25, department: "sales", ...searchParams },
    }),
    api.get(userEndpoints.GET_USER_LIST, {
      params: { page: 1, limit: 25, roleName: "super_admin", ...searchParams },
    }),
  ]);

  const users = [
    ...(salesUsersResponse.data?.data ?? []),
    ...(superAdminResponse.data?.data ?? []),
  ];
  const seen = new Set<string>();

  return users
    .filter((user: any) => {
      if (!user?.id || seen.has(user.id)) return false;
      seen.add(user.id);
      return true;
    })
    .map(mapUserToOption);
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status] ?? STATUS_STYLES.new}`}>
      {formatLabel(status)}
    </span>
  );
}

function TypeBadge({ type }: { type: string | null }) {
  if (!type) return <span className="text-neutral-400 dark:text-neutral-600">—</span>;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_STYLES[type] ?? TYPE_STYLES.others}`}>
      {formatLabel(type)}
    </span>
  );
}

// ─── Flat row type for table ─────────────────────────────────────────────────

interface FlatFollowUpRow extends FollowUpItem {
  contact_name_display: string | null;
  contact_type_display: string | null;
  contact_id_display: string | null;
}

function toFlatRows(followUps: FollowUpItem[]): FlatFollowUpRow[] {
  return followUps.map((fu) => ({
    ...fu,
    contact_name_display: fu.contact_name,
    contact_type_display: fu.contact_type,
    contact_id_display: fu.reference_contact_id ?? fu.contact_id,
  }));
}

// ─── Table columns ───────────────────────────────────────────────────────────

function buildColumns(): CommonColumnConfig[] {
  return [
    {
      field: "title",
      headerName: "Title",
      visible: true,
      cellRenderer: (params: any) => (
        <span className="text-neutral-900 dark:text-neutral-100">
          {params.value || "—"}
        </span>
      ),
    },
    {
      field: "contact_name_display",
      headerName: "Contact",
      visible: true,
      cellRenderer: (params: any) => {
        const name = params.value;
        if (!name) return <span className="text-neutral-400 dark:text-neutral-600">—</span>;
        return <span className="text-neutral-700 dark:text-neutral-300">{name}</span>;
      },
    },
    {
      field: "status",
      headerName: "Status",
      visible: true,
      cellRenderer: (params: any) => <StatusBadge status={params.value} />,
    },
    {
      field: "follow_up_type",
      headerName: "Type",
      visible: true,
      cellRenderer: (params: any) => <TypeBadge type={params.value} />,
    },
    {
      field: "follow_up_date",
      headerName: "Follow Up Date",
      visible: true,
      cellRenderer: (params: any) => (
        <span className="text-neutral-600 dark:text-neutral-400">{formatDate(params.value)}</span>
      ),
    },
    {
      field: "next_follow_up_date",
      headerName: "Next Follow Up",
      visible: true,
      cellRenderer: (params: any) => (
        <span className="text-neutral-600 dark:text-neutral-400">{formatDate(params.value)}</span>
      ),
    },
    {
      field: "contact_type_display",
      headerName: "Contact Type",
      visible: true,
      cellRenderer: (params: any) => {
        const val = params.value;
        if (!val) return <span className="text-neutral-400 dark:text-neutral-600">—</span>;
        return (
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${CONTACT_TYPE_STYLES[val] ?? "bg-neutral-100 text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-500/15 dark:text-neutral-400 dark:ring-neutral-500/30"}`}>
            {formatContactTypeLabel(val)}
          </span>
        );
      },
    },
    {
      field: "closing_date",
      headerName: "Closing Date",
      visible: true,
      cellRenderer: (params: any) => (
        <span className="text-neutral-600 dark:text-neutral-400">{formatDate(params.value)}</span>
      ),
    },
    {
      field: "description",
      headerName: "Description",
      visible: false,
      cellRenderer: (params: any) => (
        <span className="truncate text-neutral-500 dark:text-neutral-400">{params.value || "—"}</span>
      ),
    },
    {
      field: "created_by_name",
      headerName: "Created By",
      visible: true,
      cellRenderer: (params: any) => {
        const row: FlatFollowUpRow = params.data;
        const id = row.created_by;
        const name = params.value;
        if (!name) return <span className="text-neutral-400 dark:text-neutral-600">—</span>;
        if (!id) return <span className="text-neutral-600 dark:text-neutral-400">{name}</span>;
        return (
          <Link
            to={`/profile?userId=${id}`}
            onClick={(e) => e.stopPropagation()}
            className="text-brand-600 dark:text-brand-400 hover:underline transition-colors"
          >
            {name}
          </Link>
        );
      },
    },
    {
      field: "created_at",
      headerName: "Created At",
      visible: true,
      cellRenderer: (params: any) => (
        <span className="text-neutral-500 dark:text-neutral-400">{formatDate(params.value)}</span>
      ),
    },
    {
      field: "updated_at",
      headerName: "Updated At",
      visible: true,
      cellRenderer: (params: any) => (
        <span className="text-neutral-500 dark:text-neutral-400">{formatDate(params.value)}</span>
      ),
    },
  ];
}



const FOLLOWUP_VIEW_KEY = "followup-view-preference";
const FOLLOWUP_ENTITY_KEY = "follow-ups";
const getFollowUpColumnsKey = (entity: string) => `${entity}TableColumns`;
const getFollowUpColumnOrderKey = (entity: string) => `${entity}TableColumnOrder`;

const getInitialFollowUpView = (): "list" | "card" => {
  if (typeof window === "undefined") return "list";
  const stored = window.localStorage.getItem(FOLLOWUP_VIEW_KEY);
  if (stored === "list" || stored === "card") return stored;
  return "list";
};

const getStoredFollowUpColumns = (defaultCols: CommonColumnConfig[]): CommonColumnConfig[] => {
  if (typeof window === "undefined") return defaultCols;
  try {
    const savedVisibility = window.localStorage.getItem(getFollowUpColumnsKey(FOLLOWUP_ENTITY_KEY));
    let columns = defaultCols;
    if (savedVisibility) {
      const parsed: Array<{ field: string; visible: boolean }> = JSON.parse(savedVisibility);
      columns = defaultCols.map((col) => {
        const saved = parsed.find((s) => s.field === col.field);
        return saved ? { ...col, visible: saved.visible } : col;
      });
    }
    const savedOrder = window.localStorage.getItem(getFollowUpColumnOrderKey(FOLLOWUP_ENTITY_KEY));
    if (!savedOrder) return columns;
    const order: string[] = JSON.parse(savedOrder);
    return [...columns].sort((a, b) => {
      const aIndex = order.indexOf(a.field);
      const bIndex = order.indexOf(b.field);
      if (aIndex === -1 && bIndex === -1) return 0;
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });
  } catch {
    return defaultCols;
  }
};

// ─── Main page ───────────────────────────────────────────────────────────────

export default function FollowUpPage() {
  const navigate = useNavigate();
  const [view, setView] = useState<"list" | "card">(getInitialFollowUpView);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounceValue(search, 350);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const [filters, setFilters] = useState<FilterValues>({});
  const [pendingFilters, setPendingFilters] = useState<FilterValues>({});
  const pendingFiltersRef = useRef<FilterValues>({});
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const columnPanelRef = useRef<{ openPanel: () => void }>(null);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === "undefined" ? true : window.matchMedia("(min-width: 768px)").matches,
  );

  const defaultColumns = useMemo(() => buildColumns(), []);
  const [columns, setColumns] = useState<CommonColumnConfig[]>(() => getStoredFollowUpColumns(buildColumns()));

  const handleColumnsChange = useCallback((updatedColumns: CommonColumnConfig[]) => {
    setColumns(updatedColumns);
    if (typeof window === "undefined") return;
    window.localStorage.setItem(
      getFollowUpColumnsKey(FOLLOWUP_ENTITY_KEY),
      JSON.stringify(updatedColumns.map(({ field, visible }) => ({ field, visible }))),
    );
    window.localStorage.setItem(
      getFollowUpColumnOrderKey(FOLLOWUP_ENTITY_KEY),
      JSON.stringify(updatedColumns.map(({ field }) => field)),
    );
  }, []);

  const handleResetColumns = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(getFollowUpColumnsKey(FOLLOWUP_ENTITY_KEY));
      window.localStorage.removeItem(getFollowUpColumnOrderKey(FOLLOWUP_ENTITY_KEY));
    }
    setColumns(defaultColumns);
  }, [defaultColumns]);

  const viewTabs = useMemo(
    () => [
      { key: "list" as const, label: "", icon: <List className="w-4 h-4" /> as ReactNode },
      { key: "card" as const, label: "", icon: <LayoutGrid className="w-4 h-4" /> as ReactNode },
    ],
    [],
  );

  const filterFields = useMemo<FilterFieldConfig[]>(() => {
    const statusOptions = [
      { label: "New", value: "new" },
      { label: "Tellicalling", value: "tellicalling" },
      { label: "Follow Up", value: "follow_up" },
      { label: "Technical Offer", value: "technical_offer" },
      { label: "Commercial Offer", value: "commercial_offer" },
      { label: "Negotiation", value: "negotiation" },
      { label: "Converted", value: "converted" },
      { label: "Cancelled", value: "cancelled" },
      { label: "Hold", value: "hold" },
    ];

    const contactTypeOptions = [
      { label: "Lead Contact", value: "lead" },
      { label: "File Import Contact", value: "file_contact" },
    ];

    const followUpTypeOptions = [
      { label: "Call", value: "call" },
      { label: "Meeting", value: "meeting" },
      { label: "Email", value: "email" },
      { label: "Task", value: "task" },
      { label: "Chat", value: "chat" },
      { label: "Others", value: "others" },
    ];

    const filterByInput = (options: SelectOption[], input: string) => {
      const q = input.trim().toLowerCase();
      if (!q) return options;
      return options.filter((opt) => opt.label.toLowerCase().includes(q));
    };

    return [
      {
        key: "created_by",
        label: "Created By",
        type: "select",
        placeholder: "Filter by creator...",
        asyncLoadOptions: loadFollowUpUserOptions,
      },
      {
        key: "status",
        label: "Status",
        type: "select",
        options: statusOptions,
        placeholder: "Filter by status...",
        asyncLoadOptions: async (input) => filterByInput(statusOptions, input),
      },
      {
        key: "contact_type",
        label: "Contact Type",
        type: "select",
        options: contactTypeOptions,
        placeholder: "Filter by contact type...",
        asyncLoadOptions: async (input) => filterByInput(contactTypeOptions, input),
      },
      {
        key: "follow_up_type",
        label: "Follow Up Type",
        type: "select",
        options: followUpTypeOptions,
        placeholder: "Filter by type...",
        asyncLoadOptions: async (input) => filterByInput(followUpTypeOptions, input),
      },
      {
        key: "follow_up_date",
        label: "Follow Up Date",
        type: "date" as const,
      },
      {
        key: "next_follow_up_date",
        label: "Next Follow Up",
        type: "date" as const,
      },
      {
        key: "closing_date",
        label: "Closing Date",
        type: "date" as const,
      },
      {
        key: "created_at",
        label: "Created At",
        type: "date" as const,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "updated_at",
        label: "Updated At",
        type: "date" as const,
        max: () => TODAY_INPUT_DATE,
      },
    ];
  }, []);

  const { data, isLoading } = useGetMyFollowUpsQuery({
    search: debouncedSearch || undefined,
    created_by: filters.created_by?.trim() ? filters.created_by.trim() : undefined,
    status: filters.status?.trim() ? filters.status.trim() : undefined,
    contact_type: filters.contact_type?.trim() ? filters.contact_type.trim() : undefined,
    follow_up_type: filters.follow_up_type?.trim() ? filters.follow_up_type.trim() : undefined,
    follow_up_date: filters.follow_up_date?.trim() ? filters.follow_up_date.trim() : undefined,
    next_follow_up_date: filters.next_follow_up_date?.trim() ? filters.next_follow_up_date.trim() : undefined,
    closing_date: filters.closing_date?.trim() ? filters.closing_date.trim() : undefined,
    created_at: filters.created_at?.trim() ? filters.created_at.trim() : undefined,
    updated_at: filters.updated_at?.trim() ? filters.updated_at.trim() : undefined,
    page,
    limit: pageSize,
  });

  const followUps = data?.followUps ?? [];
  const pagination = data?.pagination;
  const total = pagination?.total ?? 0;
  const totalPages = pagination?.totalPages ?? 1;

  const flatRows = useMemo(() => toFlatRows(followUps), [followUps]);

  const handleRowClick = useCallback((row: FlatFollowUpRow) => {
    if (row.contact_type === "lead") {
      const leadId = row.contact_id;
      if (leadId) navigate(`/leads/${leadId}`);
    } else if (row.contact_type === "file_contact") {
      const fileId = row.import_file_id;
      const contactId = row.contact_id;
      if (fileId && contactId) navigate(`/sales-imports/${fileId}/contacts/${contactId}`);
    }
  }, [navigate]);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleFiltersChange = useCallback((val: FilterValues) => {
    setPendingFilters(val);
    pendingFiltersRef.current = val;
  }, []);

  const handleApplyFilters = useCallback(() => {
    setFilters(pendingFiltersRef.current);
    setPage(1);
    setShowFilterPanel(false);
  }, []);

  const handleResetFilters = useCallback(() => {
    setPendingFilters({});
    pendingFiltersRef.current = {};
    setFilters({});
    setPage(1);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(FOLLOWUP_VIEW_KEY, view);
  }, [view]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const handleChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  useEffect(() => {
    if (!showMobileMenu) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target as Node) &&
        menuButtonRef.current &&
        !menuButtonRef.current.contains(event.target as Node)
      ) {
        setShowMobileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showMobileMenu]);

  return (
    <div className="flex h-full max-h-full min-h-0 flex-col gap-1 overflow-hidden text-neutral-900 dark:text-neutral-100 outline-none">
      {/* Header */}
      {/* <div className="card shrink-0 rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.08)] dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600/10 dark:bg-brand-600/20">
              <PhoneCall className="h-5 w-5 text-brand-600 dark:text-brand-400" />
            </span>
            <h1 className="text-xl font-semibold text-neutral-900 dark:text-neutral-dark-950">
              Follow Ups
            </h1>
          </div>
          <p className="ml-11 text-sm text-neutral-500 dark:text-neutral-dark-700">
            All your follow-ups in newest-first order.
          </p>
        </div>
      </div> */}

      {/* Toolbar */}
      <div className="w-full rounded-xl py-1 shrink-0">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:flex-nowrap xl:justify-between">
          <div className="flex min-w-0 flex-1 flex-row flex-wrap items-stretch gap-2 md:flex-nowrap md:items-center">
            <div className="w-full flex-[0_1_240px] sm:flex-1 xl:max-w-[280px]">
              <Input
                type="text"
                placeholder="Search by contact name..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                startIcon={<Search className="h-4 w-4" />}
                className="h-10 rounded-xl"
              />
            </div>
          </div>
          <div className="flex w-full flex-row items-center justify-start gap-2 sm:w-auto sm:flex-nowrap sm:items-center">
            {isDesktop ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowFilterPanel(true)}
                  className="h-10 justify-center rounded-lg px-3 text-[13px]"
                >
                  <FilterIcon className="h-4 w-4" />
                  Filters
                </Button>
                {view === "list" ? (
                  <Button
                    variant="secondary"
                    onClick={() => columnPanelRef.current?.openPanel()}
                    className="h-10 justify-center rounded-lg px-3 text-[13px]"
                  >
                    <Columns2 className="h-4 w-4" />
                    Columns
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="flex items-center justify-start gap-2">
                <ModuleViewToggle
                  options={viewTabs}
                  value={view}
                  onChange={(key) => setView(key as "list" | "card")}
                />
                <button
                  ref={menuButtonRef}
                  type="button"
                  onClick={() => setShowMobileMenu((p) => !p)}
                  className="btn-icon-sm relative"
                  aria-label="More options"
                >
                  <MoreVertical className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                </button>
                {showMobileMenu &&
                  createPortal(
                    <div className="fixed inset-0 z-[100]" onClick={() => setShowMobileMenu(false)}>
                      <div
                        ref={mobileMenuRef}
                        className="absolute right-4 top-52 bg-white dark:bg-neutral-800 rounded-xl shadow-2xl border border-neutral-200 dark:border-neutral-dark-200 p-2 min-w-[200px] z-[101]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setShowFilterPanel(true);
                            setShowMobileMenu(false);
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                        >
                          <span className="text-base">
                            <FilterIcon className="h-4 w-4" />
                          </span>
                          <span>Filters</span>
                        </button>
                        {view === "list" ? (
                          <button
                            type="button"
                            onClick={() => {
                              columnPanelRef.current?.openPanel();
                              setShowMobileMenu(false);
                            }}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                          >
                            <span className="text-base">
                              <Columns2 className="h-4 w-4" />
                            </span>
                            <span>Columns</span>
                          </button>
                        ) : null}
                      </div>
                    </div>,
                    document.body,
                  )}
              </div>
            )}
            {isDesktop ? (
              <ModuleViewToggle
                options={viewTabs}
                value={view}
                onChange={(key) => setView(key as "list" | "card")}
              />
            ) : null}
          </div>
        </div>
      </div>

      <CommonFilterPanel
        open={showFilterPanel}
        onClose={() => setShowFilterPanel(false)}
        filterFields={filterFields}
        filters={pendingFilters}
        onFiltersChange={handleFiltersChange}
        onApplyFilters={handleApplyFilters}
        onClearFilters={handleResetFilters}
        title="Follow Up Filters"
        entityKey="follow-ups"
      />

      {/* TABLE */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-1">
        {view === "card" ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <CommonCardList
              data={flatRows}
              columns={columns.filter((c) => c.visible)}
              loading={isLoading}
              getRowId={(row: FlatFollowUpRow) => row.id}
              entityLabel="Follow Up"
              page={page}
              pageSize={pageSize}
              total={total}
              totalPages={totalPages}
              onPageChange={(newPage: number, newPageSize?: number) => {
                setPage(newPage);
                if (newPageSize) setPageSize(newPageSize);
              }}
              onRowClick={handleRowClick}
            />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <CommonTable
              key={`follow-ups-${page}-${pageSize}-${debouncedSearch}-${filters.created_by ?? ""}-${filters.status ?? ""}-${filters.contact_type ?? ""}-${filters.follow_up_type ?? ""}`}
              entityKey="follow-ups"
              refColumnPanel={columnPanelRef}
              columns={columns}
              defaultColumns={defaultColumns}
              columnSelectorTitle="Follow Up Columns"
              data={flatRows}
              loading={isLoading}
              className="rounded-xl"
              onColumnsChange={handleColumnsChange}
              onResetColumns={handleResetColumns}
              page={page}
              pageSize={pageSize}
              total={total}
              totalPages={totalPages}
              onPageChange={(nextPage: number, newPageSize?: number) => {
                setPage(nextPage);
                if (newPageSize) setPageSize(newPageSize);
              }}
              onRowClick={handleRowClick}
            />
          </div>
        )}
      </div>
    </div>
  );
}
