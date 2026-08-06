/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarRange,
  Columns2,
  Filter,
  LayoutGrid,
  List,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Skeleton from "@/components/common/Skeleton";
import CommonTable, {
  type CommonColumnConfig,
} from "@/components/core/table/CommonTable";
import CommonFilterPanel, {
  type FilterValues,
} from "@/components/core/table/CommonFilterPanel";
import { useAppSelector } from "@/store/hooks";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useWindowSize } from "usehooks-ts";
import { useListBoardViewportSync } from "@/hooks/useViewportPrimaryViewSync";
import {
  useListSalesTargetsSummaryQuery,
  useDeleteSalesTargetMutation,
  type SalesTargetSummary,
} from "@/services/operations/report/api";
import {
  canCreateSalesTarget,
  canDeleteSalesTarget,
  canUpdateSalesTarget,
  canViewTeamTargets,
  cardSurface,
  formatCurrency,
  formatDateLabel,
  formatPercentage,
  getPeriodLabel,
  getReportColumnOrderKey,
  getReportColumnsVisibilityKey,
  getRestoredReportColumns,
  getTargetLifecycle,
  getTargetLifecycleLabel,
  getStatusTone,
  hasSalesReportAccess,
  normalizeStatus,
  reportActionButtonClass,
  reportFilterFields,
  reportToolbarDangerButtonClass,
  reportToolbarSecondaryButtonClass,
} from "./adminReportHelpers";
import {
  BulkDeleteSalesTargetsModal,
  CreateSalesTargetModal,
  DeleteSalesTargetModal,
  EditSalesTargetModal,
  ReportTableSkeleton,
  SalesTargetAchievementPanel,
  SummaryCards,
} from "./salesReportComponents";
import SalesTargetCards from "./SalesTargetCards";

function SalesTargetsViewMenu({
  view,
  onViewChange,
  onOpenColumns,
  onBulkDelete,
  canDelete,
  deleteDisabled,
}: {
  view: "list" | "board";
  onViewChange: (next: "list" | "board") => void;
  onOpenColumns: () => void;
  onBulkDelete: () => void;
  canDelete: boolean;
  deleteDisabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const viewTabs = useMemo(
    () => [
      {
        key: "list" as const,
        label: "List",
        icon: <List className="h-4 w-4" />,
      },
      {
        key: "board" as const,
        label: "Board",
        icon: <LayoutGrid className="h-4 w-4" />,
      },
    ],
    [],
  );

  useEffect(() => {
    const close = () => setOpen(false);
    if (!open) return;
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <div className="relative sm:hidden">
      <button
        type="button"
        className="card inline-flex h-11 w-11 items-center justify-center rounded-xl p-0 shadow-sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        title="View options"
      >
        <MoreVertical className="h-5 w-5 text-neutral-700 dark:text-neutral-200" />
      </button>
      {open ? (
        <div
          className="absolute right-0 top-[calc(100%+8px)] z-50 min-w-[170px] rounded-xl border border-neutral-200 bg-white p-1 shadow-lg dark:border-neutral-800 dark:bg-neutral-950"
          role="menu"
          dir="ltr"
        >
          {viewTabs.map((option) => {
            const active = option.key === view;
            return (
              <button
                key={option.key}
                type="button"
                role="menuitem"
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold ${
                  active
                    ? "bg-brand-600 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900"
                }`}
                onClick={() => {
                  onViewChange(option.key);
                  setOpen(false);
                }}
              >
                <span className={`${active ? "text-white" : "text-current"}`}>
                  {option.icon}
                </span>
                <span>{option.label}</span>
              </button>
            );
          })}

          <div className="my-1 border-t border-neutral-200 dark:border-neutral-800" />

          {view === "list" ? (
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900"
              onClick={() => {
                onOpenColumns();
                setOpen(false);
              }}
            >
              <Columns2 className="h-4 w-4" />
              <span>Columns</span>
            </button>
          ) : null}

          {canDelete ? (
            <button
              type="button"
              role="menuitem"
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold ${
                deleteDisabled
                  ? "text-neutral-300 dark:text-neutral-700 cursor-not-allowed"
                  : "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
              }`}
              onClick={() => {
                if (deleteDisabled) return;
                onBulkDelete();
                setOpen(false);
              }}
              disabled={deleteDisabled}
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminReportsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { width: windowWidth } = useWindowSize();
  const currentUserRole = useAppSelector(
    (state) => state.auth.user?.role ?? null,
  );
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const shouldOpenCreate = searchParams.get("create") === "1";
  const [createOpen, setCreateOpen] = useState(shouldOpenCreate);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [editingTarget, setEditingTarget] = useState<SalesTargetSummary | null>(
    null,
  );
  const [deletingTarget, setDeletingTarget] =
    useState<SalesTargetSummary | null>(null);
  const [selectedTargetIds, setSelectedTargetIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<"list" | "board">("list");
  useListBoardViewportSync(setView);
  const [filters, setFilters] = useState<FilterValues>({
    report_year: "",
    period_type: "all",
    status: "all",
    lifecycle: "all",
    quarter_number: "all",
    month_number: "all",
    start_date_from: "",
    start_date_to: "",
  });
  const columnPanelRef = useRef<{ openPanel: () => void } | null>(null);

  const hasAccess = hasSalesReportAccess(currentUserRole, permissions);
  const canCreate = canCreateSalesTarget(currentUserRole, permissions);
  const canEdit = canUpdateSalesTarget(currentUserRole, permissions);
  const canDelete = canDeleteSalesTarget(currentUserRole, permissions);
  const showTeamTab = canViewTeamTargets(currentUserRole, permissions);
  const isSuperAdmin = currentUserRole === "super_admin";
  const showTabSwitcher = showTeamTab && !isSuperAdmin;
  const requestedTab = searchParams.get("tab") === "team" ? "team" : "my";
  const [activeTab, setActiveTab] = useState<"my" | "team">(
    isSuperAdmin ? "team" : showTeamTab ? requestedTab : "my",
  );

  useEffect(() => {
    setActiveTab(isSuperAdmin ? "team" : showTeamTab ? requestedTab : "my");
  }, [isSuperAdmin, requestedTab, showTeamTab]);

  useEffect(() => {
    setCreateOpen(shouldOpenCreate);
  }, [shouldOpenCreate]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearchTerm(searchTerm.trim());
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [searchTerm]);

  const effectiveTab = showTeamTab ? activeTab : "my";
  const reportEntityKey = `adminSalesTargets-${effectiveTab}`;
  const deleteMutation = useDeleteSalesTargetMutation();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearchTerm, effectiveTab, filters, pageSize]);

  useEffect(() => {
    setSelectedTargetIds([]);
    setDeletingTarget(null);
    setEditingTarget(null);
    setSelectedTargetId(null);
    setBulkDeleteOpen(false);
  }, [effectiveTab]);

  const openCreatePanel = (tab: "my" | "team") => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("create", "1");
    nextParams.set("tab", tab);
    setSearchParams(nextParams, { replace: true });
  };

  const closeCreatePanel = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("create");
    setSearchParams(nextParams, { replace: true });
  };

  const { data: summaryData, isLoading: summaryLoading } =
    useListSalesTargetsSummaryQuery(
      {
        page,
        limit: pageSize,
        report_year: filters.report_year || undefined,
        period_type:
          filters.period_type !== "all" ? filters.period_type : undefined,
        status: filters.status !== "all" ? filters.status : undefined,
        quarter_number:
          filters.quarter_number !== "all"
            ? Number(filters.quarter_number)
            : undefined,
        month_number:
          filters.month_number !== "all"
            ? Number(filters.month_number)
            : undefined,
        start_date_from: filters.start_date_from || undefined,
        start_date_to: filters.start_date_to || undefined,
        assigned_to_user_id:
          effectiveTab === "my" ? (currentUserId ?? undefined) : undefined,
      },
      hasAccess,
    );

  const allSummaries = useMemo(() => summaryData?.data ?? [], [summaryData]);
  const pagination = summaryData?.meta?.pagination;

  const summaries = useMemo(() => {
    if (effectiveTab === "my") {
      return allSummaries.filter(
        (s) =>
          (s as any).assigned_to_user_id === currentUserId ||
          s.assigned_user?.id === currentUserId,
      );
    }

    return allSummaries.filter(
      (s) =>
        (currentUserRole === "super_admin" ||
          currentUserRole === "admin" ||
          (s as any).assigned_by_user_id === currentUserId) &&
        (s as any).assigned_to_user_id !== currentUserId &&
        s.assigned_user?.id !== currentUserId,
    );
  }, [allSummaries, effectiveTab, currentUserId, currentUserRole]);

  const filteredSummaries = useMemo(() => {
    const query = debouncedSearchTerm.toLowerCase();

    return summaries.filter((target) => {
      const matchesSearch =
        !query ||
        [
          target.report_name,
          target.report_year,
          target.assigned_to_name,
          target.assigned_to_email,
          target.assigned_by_name,
          target.assigned_by_email,
          target.start_date,
          target.end_date,
          normalizeStatus(target.status),
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const matchesYear =
        !filters.report_year ||
        String(target.report_year ?? "")
          .toLowerCase()
          .includes(filters.report_year.toLowerCase());
      const matchesPeriod =
        filters.period_type === "all" ||
        target.period_type === filters.period_type;
      const matchesStatus =
        filters.status === "all" ||
        String(target.status ?? "on_track").toLowerCase() === filters.status;
      const matchesLifecycle =
        filters.lifecycle === "all" ||
        getTargetLifecycle(target) === String(filters.lifecycle).toLowerCase();

      return (
        matchesSearch &&
        matchesYear &&
        matchesPeriod &&
        matchesStatus &&
        matchesLifecycle
      );
    });
  }, [debouncedSearchTerm, filters, summaries]);

  const handleDeleteTarget = async (target: SalesTargetSummary) => {
    if (!target.id) return;
    await deleteMutation.mutateAsync(target.id);
    setDeletingTarget(null);
    setSelectedTargetIds((current) => current.filter((id) => id !== target.id));
  };

  const handleBulkDeleteTargets = async () => {
    if (!selectedTargetIds.length) return;
    const selectedIdSet = new Set(selectedTargetIds);
    const targetsToDelete = filteredSummaries.filter((target) =>
      selectedIdSet.has(target.id),
    );

    for (const target of targetsToDelete) {
      await deleteMutation.mutateAsync(target.id);
    }

    setSelectedTargetIds([]);
    setBulkDeleteOpen(false);
  };

  const baseTargetColumns = useMemo<CommonColumnConfig[]>(
    () => [
      {
        field: "report_name",
        headerName: "Report Name",
        visible: true,
        minWidth: 280,
        pinned: "left",
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => {
          if (!data) return "—";
          return (
            <div className="flex min-w-0 items-center ">
              <span className="truncate text-[13px] font-semibold text-neutral-900 dark:text-neutral-100">
                {data.report_name || "—"}
              </span>
            </div>
          );
        },
      },
      {
        field: "report_year",
        headerName: "Report Year",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: string }) => (
          <span className="text-[13px] font-medium text-neutral-700 dark:text-neutral-200">
            {value || "—"}
          </span>
        ),
      },
      {
        field: "period_type",
        headerName: "Period",
        visible: true,
        minWidth: 130,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => (
            <span className="inline-flex rounded-full px-2.5 py-1 text-[13px] font-semibold text-neutral-700 dark:text-neutral-200">
              {data ? getPeriodLabel(data) : "—"}
            </span>
        ),
      },
      {
        field: "period_type",
        headerName: "Target Status",
        visible: true,
        minWidth: 150,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => (
          <div className="flex">
            {data ? (
              <span className="inline-flex rounded-full px-2.5 py-1 text-[13px] font-semibold text-neutral-700 dark:text-neutral-200">
                {getTargetLifecycleLabel(data)}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        field: "assigned_to_name",
        headerName: effectiveTab === "my" ? "Owner" : "Assigned To",
        visible: true,
        minWidth: 190,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => {
          const assignedToId =
            data?.assigned_to_user_id ?? data?.assigned_user?.id;
          const assignedToLabel =
            data?.assigned_to_name ?? data?.assigned_user?.name ?? "—";

          return (
            <div className="flex min-w-0 flex-col">
              {assignedToId && assignedToLabel !== "—" ? (
                <button
                  type="button"
                  className="max-w-full truncate text-left text-[13px] font-medium text-brand-600 decoration-brand-500 decoration-2 underline-offset-4 transition-colors hover:text-brand-700 hover:underline dark:text-brand-400 dark:hover:text-brand-300"
                  onClick={() => navigate(`/profile?userId=${assignedToId}`)}
                >
                  {assignedToLabel}
                </button>
              ) : (
                <span className="truncate text-[13px] font-medium text-neutral-900 dark:text-neutral-100">
                  {assignedToLabel}
                </span>
              )}
            </div>
          );
        },
      },
      {
        field: "assigned_by_name",
        headerName: "Assigned By",
        visible: true,
        minWidth: 190,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => {
          const assignedById = data?.assigned_by_user_id;
          const assignedByLabel = data?.assigned_by_name ?? "—";

          return (
            <div className="flex min-w-0 flex-col">
              {assignedById && assignedByLabel !== "—" ? (
                <button
                  type="button"
                  className="max-w-full truncate text-left text-[13px] font-medium text-brand-600 decoration-brand-500 decoration-2 underline-offset-4 transition-colors hover:text-brand-700 hover:underline dark:text-brand-400 dark:hover:text-brand-300"
                  onClick={() => navigate(`/profile?userId=${assignedById}`)}
                >
                  {assignedByLabel}
                </button>
              ) : (
                <span className="truncate text-[13px] font-medium text-neutral-900 dark:text-neutral-100">
                  {assignedByLabel}
                </span>
              )}
            </div>
          );
        },
      },
      {
        field: "timeline",
        headerName: "Timeline",
        visible: true,
        minWidth: 210,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => (
          <div className="flex min-w-0 items-center gap-2 text-[13px] text-neutral-700 dark:text-neutral-200">
            <CalendarRange className="h-4 w-4 shrink-0 text-neutral-400" />
            <span className="truncate">
              {formatDateLabel(data?.start_date)} -{" "}
              {formatDateLabel(data?.end_date)}
            </span>
          </div>
        ),
      },
      {
        field: "target_amount",
        headerName: "Target Amount",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: number }) => (
          <span className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-100">
            {formatCurrency(value ?? 0)}
          </span>
        ),
      },
      {
        field: "achieved_amount",
        headerName: "Achieved",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: number }) => (
          <span className="text-[13px] font-semibold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(value ?? 0)}
          </span>
        ),
      },
      {
        field: "billed_amount",
        headerName: "Billed",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: number }) => (
          <span className="text-[13px] font-semibold text-blue-600 dark:text-blue-400">
            {formatCurrency(value ?? 0)}
          </span>
        ),
      },
      {
        field: "variance_amount",
        headerName: "Variance",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: number }) => (
          <span
            className={`text-[13px] font-semibold ${(value ?? 0) > 0 ? "text-green-600 dark:text-green-400" : (value ?? 0) < 0 ? "text-rose-600 dark:text-rose-400" : "text-neutral-900 dark:text-neutral-100"}`}
          >
            {formatCurrency(value ?? 0)}
          </span>
        ),
      },
      {
        field: "remaining_amount",
        headerName: "Remaining",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: number }) => (
          <span className="text-[13px] font-semibold text-amber-600 dark:text-amber-400">
            {formatCurrency(value ?? 0)}
          </span>
        ),
      },
      {
        field: "achievement_percent",
        headerName: "Progress",
        visible: true,
        minWidth: 200,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => {
          const percentage = Number(data?.achievement_percent ?? 0);
          return (
            <div className="min-w-0 h-full flex items-center">
              <div className="mt-[1px] flex items-center justify-between gap-2 w-full">
                <span className="text-[12px] flex gap-2 font-semibold text-neutral-900 dark:text-neutral-100">
                  {formatPercentage(percentage)}{" "}
                </span>
                <span
                  className={`inline-flex h-[2rem] min-w-[76px] items-center justify-center rounded-md border px-3 text-[10px] font-semibold leading-none ${getStatusTone(data?.status)}`}
                >
                  {normalizeStatus(data?.status)}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        field: "actions",
        headerName: "Actions",
        visible: true,
        minWidth: 350,
        cellRenderer: ({ data }: { data?: SalesTargetSummary }) => (
          <div className="flex items-center gap-2 w-full p-[3px]">
            <Button
              type="button"
              variant="secondary"
              className={reportActionButtonClass}
              data-no-row-click="true"
              onClick={() => data?.id && setSelectedTargetId(data.id)}
            >
              <TrendingUp className="h-4 w-4" />
              View Achievement
              <ArrowRight className="h-4 w-4" />
            </Button>
            {canEdit ? (
              <Button
                type="button"
                variant="secondary"
                className={reportActionButtonClass}
                data-no-row-click="true"
                onClick={() => data && setEditingTarget(data)}
              >
                <Pencil className="h-4 w-4 text-brand-600" />
              </Button>
            ) : null}
            {canDelete ? (
              <Button
                type="button"
                variant="secondary"
                className={`${reportActionButtonClass} text-rose-600 hover:text-rose-700 dark:text-rose-600 dark:hover:text-rose-200`}
                data-no-row-click="true"
                onClick={() => data && setDeletingTarget(data)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            ) : null}
          </div>
        ),
      },
    ],
    [canDelete, canEdit, effectiveTab, navigate],
  );
  const [targetColumns, setTargetColumns] = useState<CommonColumnConfig[]>(() =>
    getRestoredReportColumns(reportEntityKey, baseTargetColumns),
  );

  useEffect(() => {
    setTargetColumns(
      getRestoredReportColumns(reportEntityKey, baseTargetColumns),
    );
  }, [baseTargetColumns, reportEntityKey]);

  const handleTargetColumnsChange = useCallback(
    (nextColumns: CommonColumnConfig[]) => {
      setTargetColumns(nextColumns);
      const visibilityToSave = nextColumns.map((column) => ({
        field: column.field,
        visible: column.visible,
      }));
      localStorage.setItem(
        getReportColumnsVisibilityKey(reportEntityKey),
        JSON.stringify(visibilityToSave),
      );
    },
    [reportEntityKey],
  );

  const handleResetTargetColumns = useCallback(() => {
    localStorage.removeItem(getReportColumnsVisibilityKey(reportEntityKey));
    localStorage.removeItem(getReportColumnOrderKey(reportEntityKey));
    setTargetColumns(baseTargetColumns);
  }, [baseTargetColumns, reportEntityKey]);

  const effectiveTargetColumns = useMemo(() => {
    // Keep pinned columns on desktop; remove pinned on mobile to avoid "stuck" first column.
    if (windowWidth >= 768) return targetColumns;
    return targetColumns.map((col) =>
      "pinned" in col ? { ...col, pinned: undefined } : col,
    );
  }, [targetColumns, windowWidth]);

  const isLoading = summaryLoading;

  if (!hasAccess) {
    return (
      <div className="min-h-full space-y-6 pb-4 md:pb-6">
        <div className="rounded-[28px] border border-dashed border-neutral-300 bg-white p-10 text-center shadow-sm dark:border-neutral-700 dark:bg-neutral-950">
          <p className="text-lg font-semibold text-neutral-900 dark:text-white">
            Access Restricted
          </p>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
            You don't have permission to view sales reports.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-col gap-6 overflow-x-hidden overflow-y-auto pb-4 md:h-full md:flex-1 md:overflow-hidden md:pb-6">
     

      {/* Summary Cards */}
      {isLoading ? (
        <div className="grid shrink-0 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-[24px]" />
          ))}
        </div>
      ) : (
        <div className="shrink-0">
          <SummaryCards summaries={filteredSummaries} />
        </div>
      )}
      {/* Tabs — only show team tab for admin/super_admin */}
      {showTabSwitcher && (
        <div className="flex shrink-0 gap-1 rounded-2xl border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-800 dark:bg-neutral-900">
          <button
            type="button"
            onClick={() => {
              setActiveTab("my");
              const nextParams = new URLSearchParams(searchParams);
              nextParams.set("tab", "my");
              setSearchParams(nextParams, { replace: true });
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              effectiveTab === "my"
                ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-900 dark:text-white"
                : "text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200"
            }`}
          >
            <User className="h-4 w-4" />
            My Target
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("team");
              const nextParams = new URLSearchParams(searchParams);
              nextParams.set("tab", "team");
              setSearchParams(nextParams, { replace: true });
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              effectiveTab === "team"
                ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-900 dark:text-white"
                : "text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200"
            }`}
          >
            <Users className="h-4 w-4" />
            My Team Target
          </button>
        </div>
      )}
      {/* Target Cards Grid */}
      <section className="flex min-h-0 flex-1 flex-col">
        <div className="mb-1 shrink-0 rounded-[24px]">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <Input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by target name, user, email, year..."
              startIcon={<Search className="h-4 w-4" />}
              className="h-11 rounded-xl border-neutral-200 bg-white text-neutral-900 shadow-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
              divClassName="w-full xl:max-w-[520px]"
            />
            <div className="flex flex-wrap items-center gap-3">
              {canCreate ? (
                <Button
                  type="button"
                  variant="primary"
                  className="btn-primary h-11 shrink-0 rounded-md px-5 text-white"
                  onClick={() => openCreatePanel(effectiveTab)}
                >
                  <Plus className="h-4 w-4" />
                  New Target
                </Button>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                className={reportToolbarSecondaryButtonClass}
                onClick={() => setFiltersOpen(true)}
              >
                <Filter className="h-4 w-4" />
                Filter
              </Button>
              {view === "list" ? (
                <Button
                  type="button"
                  variant="secondary"
                  className={`${reportToolbarSecondaryButtonClass} hidden sm:inline-flex`}
                  onClick={() => columnPanelRef.current?.openPanel()}
                >
                  <Columns2 className="h-4 w-4" />
                  Columns
                </Button>
              ) : null}
              <div className="flex flex-wrap items-center justify-end gap-2 ">
                <div
                  className="hidden sm:flex items-center gap-1 card rounded-xl p-1 shadow-sm"
                  dir="ltr"
                >
                  <button
                    type="button"
                    className={`h-9 rounded-lg px-3 font-semibold transition-colors ${
                      view === "list"
                        ? "bg-brand-600 text-white"
                        : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900"
                    }`}
                    onClick={() => setView("list")}
                    title="List view"
                  >
                    <List className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={`h-9 rounded-lg px-3 font-semibold transition-colors ${
                      view === "board"
                        ? "bg-brand-600 text-white"
                        : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900"
                    }`}
                    onClick={() => setView("board")}
                    title="Board view"
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                </div>
                <SalesTargetsViewMenu
                  view={view}
                  onViewChange={setView}
                  onOpenColumns={() => columnPanelRef.current?.openPanel()}
                  onBulkDelete={() => setBulkDeleteOpen(true)}
                  canDelete={Boolean(canDelete)}
                  deleteDisabled={selectedTargetIds.length === 0}
                />
              </div>

              {canDelete ? (
                <Button
                  type="button"
                  variant="danger"
                  className={`${reportToolbarDangerButtonClass} hidden sm:inline-flex`}
                  onClick={() => setBulkDeleteOpen(true)}
                  disabled={selectedTargetIds.length === 0}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              ) : null}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-500 dark:text-neutral-400">
            {selectedTargetIds.length > 0 && (
              <span className="rounded-full border border-brand-200 bg-brand-50 px-4 py-1 text-xs font-medium text-brand-600 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-300">
                {selectedTargetIds.length} selected
              </span>
            )}
            {(searchTerm ||
              filters.report_year ||
              filters.period_type !== "all" ||
              filters.status !== "all" ||
              filters.lifecycle !== "all" ||
              filters.quarter_number !== "all" ||
              filters.month_number !== "all" ||
              filters.start_date_from ||
              filters.start_date_to) && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setFilters({
                    report_year: "",
                    period_type: "all",
                    status: "all",
                    lifecycle: "all",
                    quarter_number: "all",
                    month_number: "all",
                    start_date_from: "",
                    start_date_to: "",
                  });
                  setPage(1);
                }}
                className="text-sm font-semibold text-brand-600 transition-colors hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="min-h-0 flex-1">
            <ReportTableSkeleton
              columns={10}
              rows={8}
              cardSurface={cardSurface}
            />
          </div>
        ) : filteredSummaries.length === 0 ? (
          <div className={`${cardSurface} border-dashed p-10 text-center`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
              <Target className="h-6 w-6" />
            </div>
            <p className="mt-4 text-lg font-semibold text-neutral-900 dark:text-white">
              No sales targets yet
            </p>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              Create your first sales target to start tracking team performance.
            </p>
            {canCreate ? (
              <div className="mt-5">
                <Button
                  type="button"
                  variant="primary"
                  className="btn-primary h-11 rounded-xl px-5 text-white"
                  onClick={() => openCreatePanel(effectiveTab)}
                >
                  <Plus className="h-4 w-4" />
                  Create First Target
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div
            className={`${cardSurface} flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-visible sm:overflow-hidden`}
          >
            {view === "board" ? (
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <SalesTargetCards
                  targets={filteredSummaries}
                  loading={isLoading}
                  columns={effectiveTargetColumns}
                  page={page}
                  pageSize={pageSize}
                  total={filteredSummaries.length}
                  totalPages={pagination?.totalPages ?? 1}
                  onPageChange={(nextPage: number, nextPageSize: number) => {
                    setPage(nextPage);
                    setPageSize(nextPageSize);
                  }}
                  onRowClick={(target) =>
                    target?.id && setSelectedTargetId(target.id)
                  }
                  entityKey={reportEntityKey}
                />
              </div>
            ) : (
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-2">
                <CommonTable
                  className="flex min-h-0 flex-1 flex-col overflow-hidden"
                  key={reportEntityKey}
                  entityKey={reportEntityKey}
                  columns={effectiveTargetColumns}
                  defaultColumns={baseTargetColumns}
                  data={filteredSummaries}
                  loading={isLoading}
                  gridOptions={{
                    defaultColDef: { suppressMenu: true },
                  }}
                  page={page}
                  pageSize={pageSize}
                  total={filteredSummaries.length}
                  totalPages={pagination?.totalPages ?? 1}
                  onPageChange={(nextPage: number, nextPageSize: number) => {
                    setPage(nextPage);
                    setPageSize(nextPageSize);
                  }}
                  getRowId={(params: { data?: SalesTargetSummary }) =>
                    params.data?.id ?? ""
                  }
                  onSelectionChanged={setSelectedTargetIds}
                  refColumnPanel={columnPanelRef}
                  onColumnsChange={handleTargetColumnsChange}
                  onResetColumns={handleResetTargetColumns}
                />
              </div>
            )}
          </div>
        )}
      </section>

      <CommonFilterPanel
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filterFields={reportFilterFields}
        filters={filters}
        onFiltersChange={setFilters}
        onApplyFilters={() => setPage(1)}
        onClearFilters={() =>
          setFilters({
            report_year: "",
            period_type: "all",
            status: "all",
            lifecycle: "all",
            quarter_number: "all",
            month_number: "all",
            start_date_from: "",
            start_date_to: "",
          })
        }
        entityKey={reportEntityKey}
        title="Report Filters"
        defaultFilters={{
          report_year: "",
          period_type: "all",
          status: "all",
          lifecycle: "all",
          quarter_number: "all",
          month_number: "all",
          start_date_from: "",
          start_date_to: "",
        }}
      />

      {/* Modals & Panels */}
      <CreateSalesTargetModal
        open={createOpen}
        onClose={closeCreatePanel}
        forTeam={effectiveTab === "team"}
      />

      <EditSalesTargetModal
        open={Boolean(editingTarget)}
        onClose={() => setEditingTarget(null)}
        target={editingTarget}
      />

      <DeleteSalesTargetModal
        open={Boolean(deletingTarget)}
        onClose={() => setDeletingTarget(null)}
        target={deletingTarget}
        onConfirm={() => deletingTarget && handleDeleteTarget(deletingTarget)}
        loading={deleteMutation.isPending}
      />

      <BulkDeleteSalesTargetsModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        count={selectedTargetIds.length}
        onConfirm={handleBulkDeleteTargets}
        loading={deleteMutation.isPending}
      />

      <SalesTargetAchievementPanel
        targetId={selectedTargetId}
        open={Boolean(selectedTargetId)}
        onClose={() => setSelectedTargetId(null)}
      />
    </div>
  );
}
