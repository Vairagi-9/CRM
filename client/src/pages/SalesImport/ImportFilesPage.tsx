import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { getIndianStateOptions } from "@/utils/indianStates";
import {
  BarChart2,
  Filter as FilterIcon,
  MoreVertical,
  Trash2,
  Upload,
} from "lucide-react";
import CommonDataView from "@/components/core/table/CommonDataView";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import CommonToolbar from "@/components/core/table/CommonToolbar";
import CommonFilterPanel from "@/components/core/table/CommonFilterPanel";
import type { FilterValues, FilterFieldConfig } from "@/components/core/table/CommonFilterPanel";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import SalesImportPanel from "@/components/core/sales-import/SalesImportPanel";
import {
  useImportFilesQuery,
  useImportFileStateAnalyticsQuery,
  useBulkDeleteImportFilesMutation,
  type ImportFileItem,
  type ImportFileStateAnalyticsFilters,
} from "@/services/operations/salesImport/api";
import { useAppSelector } from "@/store/hooks";

const STATE_ANALYTICS_FILTER_FIELDS: FilterFieldConfig[] = [
  { key: "state", label: "State", type: "select", placeholder: "Select state...", asyncLoadOptions: getIndianStateOptions },
  { key: "from",  label: "From Date", type: "date" },
  { key: "to",    label: "To Date",   type: "date", min: (f) => f.from || undefined },
];

// ── Status colours (same as detail page) ─────────────────────────────────────

const BarCell = ({ value, max, color, fmt }: { value: number; max: number; color: string; fmt: (n: number) => string }) => (
  <div className="flex items-center gap-2.5 pr-4">
    <div className="flex-1 h-1 rounded-full bg-neutral-100 dark:bg-neutral-700 overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.round((value / max) * 100)}%` }} />
    </div>
    <span className="w-9 text-right text-[12px] text-neutral-500 dark:text-neutral-400">{fmt(value)}</span>
  </div>
);

// ── State Analytics Section ───────────────────────────────────────────────────

type StateAnalyticsSectionProps = {
  filters: ImportFileStateAnalyticsFilters;
  isVisible: boolean;
};

const StateAnalyticsSection = ({ filters, isVisible }: StateAnalyticsSectionProps) => {
  const { data, isLoading } = useImportFileStateAnalyticsQuery(filters, { enabled: isVisible });
  if (!isVisible) return null;

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-neutral-100 dark:bg-neutral-800" />
          ))}
        </div>
      </div>
    );
  }

  const rows = data?.analytics ?? [];
  const mxF = Math.max(...rows.map(r => r.file_count), 1);
  const mxC = Math.max(...rows.map(r => r.total_contacts), 1);
  const mxL = Math.max(...rows.map(r => r.total_leads), 1);
  const totF = rows.reduce((s, r) => s + r.file_count, 0);
  const totC = rows.reduce((s, r) => s + r.total_contacts, 0);
  const totL = rows.reduce((s, r) => s + r.total_leads, 0);
  const avgConv = totC > 0 ? ((totL / totC) * 100).toFixed(1) : "0.0";
  const fmt = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900">

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100 dark:border-neutral-800">
        <div className="flex items-center gap-2">
          <BarChart2 className="h-3.5 w-3.5 text-neutral-400" />
          <span className="text-[13px] font-medium text-neutral-900 dark:text-neutral-100">Import analytics</span>
        </div>
        <span className="text-xs text-neutral-400">{rows.length} states</span>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-4 divide-x divide-neutral-100 border-b border-neutral-100 dark:divide-neutral-800 dark:border-neutral-800">
        {[
          { label: "Total files",       value: totF },
          { label: "Total contacts",    value: totC.toLocaleString() },
          { label: "Total leads",       value: totL.toLocaleString() },
          { label: "Avg. conversion",   value: `${avgConv}%` },
        ].map(({ label, value }) => (
          <div key={label} className="px-4 py-3">
            <p className="mb-1 text-[11px] text-neutral-400">{label}</p>
            <p className="text-xl font-medium text-neutral-900 dark:text-neutral-100">{value}</p>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
          <BarChart2 className="mb-2 h-8 w-8 text-neutral-300 dark:text-neutral-600" />
          <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">No analytics data found</p>
          <p className="mt-1 text-xs text-neutral-400 dark:text-neutral-500">Try adjusting your filters</p>
        </div>
      ) : (
        <>
          {/* Column headers */}
          <div className="grid grid-cols-[140px_1fr_1fr_1fr_64px] px-4 py-1.5 bg-neutral-50 border-b border-neutral-100 dark:bg-neutral-800/50 dark:border-neutral-800">
            {["State", "Files", "Contacts", "Leads"].map(h => (
              <span key={h} className="text-[11px] text-neutral-400">{h}</span>
            ))}
            <span className="text-[11px] text-neutral-400 text-right">Conv.</span>
          </div>

          {/* Rows */}
          {rows.map(row => {
            const conv = row.total_contacts > 0
              ? ((row.total_leads / row.total_contacts) * 100).toFixed(1) : "0.0";
            return (
              <div key={row.state}
                className="grid grid-cols-[140px_1fr_1fr_1fr_64px] items-center px-4 py-2 border-b border-neutral-100 last:border-0 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-800/40">
                <span className="text-[13px] text-neutral-800 dark:text-neutral-200">{row.state}</span>
                <BarCell value={row.file_count}     max={mxF} color="bg-blue-400"   fmt={fmt} />
                <BarCell value={row.total_contacts} max={mxC} color="bg-emerald-400" fmt={fmt} />
                <BarCell value={row.total_leads}    max={mxL} color="bg-amber-400"  fmt={fmt} />
                <span className="text-right text-[12px] font-medium text-emerald-600 dark:text-emerald-400">{conv}%</span>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
};


// ── Main Page ─────────────────────────────────────────────────────────────────

const ImportFilesPage = () => {
  const navigate = useNavigate();
  const { currentRole, authPermissions } = useAppSelector((state) => ({
    currentRole: state.auth.user?.role,
    authPermissions: state.auth.permissions ?? state.auth.user?.permissions ?? [],
  }));

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [search, setSearch] = useState("");
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // committedFilters drives the query — only updated on Apply.
  // panelFilters is the panel's draft state — never fed back into committedFilters
  // until the user explicitly clicks Apply.
  const [committedFilters, setCommittedFilters] = useState<ImportFileStateAnalyticsFilters>({});
  const [panelFilters, setPanelFilters] = useState<FilterValues>({});
  const panelFiltersRef = useRef<FilterValues>({});
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);

  const bulkDeleteMutation = useBulkDeleteImportFilesMutation();

  const canImportFiles =
    currentRole === "super_admin" ||
    authPermissions.includes("*") ||
    authPermissions.includes("import-file:create") ||
    authPermissions.includes("import-file:manage");

  const canDeleteFiles =
    currentRole === "super_admin" ||
    authPermissions.includes("*") ||
    authPermissions.includes("import-file:delete:own") ||
    authPermissions.includes("import-file:delete:all") ||
    authPermissions.includes("import-file:manage");

  const { data, isLoading } = useImportFilesQuery({ page, limit: pageSize, search });

  const activeFilterCount = Object.values(committedFilters).filter(Boolean).length;

  const handleFiltersChange = (next: FilterValues) => {
    panelFiltersRef.current = next;
    setPanelFilters(next);
  };

  const handleApplyFilters = (latest: FilterValues) => {
    panelFiltersRef.current = latest;
    setCommittedFilters({
      from:  latest.from  || undefined,
      to:    latest.to    || undefined,
    });
  };

  const handleClearFilters = () => {
    panelFiltersRef.current = {};
    setPanelFilters({});
    setCommittedFilters({});
  };

  // Sync panel back to committed state when it closes so reopening
  // always shows what is actually applied, not an abandoned draft.
  const handlePanelClose = () => {
    setShowFilterPanel(false);
    const synced: FilterValues = {
      ...(committedFilters.from  ? { from:  committedFilters.from  } : {}),
      ...(committedFilters.to    ? { to:    committedFilters.to    } : {}),
    };
    panelFiltersRef.current = synced;
    setPanelFilters(synced);
  };

  const columns = useMemo<CommonColumnConfig[]>(
    () => [
      {
        field: "name",
        headerName: "File Name",
        visible: true,
        minWidth: 240,
        cellRenderer: ({ data, value }: { data?: ImportFileItem; value?: string }) => {
          const fileName = value || data?.name || "—";
          if (!data?.id) return fileName;

          return (
            <div className="flex h-full min-h-0 min-w-0 items-center">
              <button
                type="button"
                onClick={() => navigate(`/sales-imports/${data.id}`)}
                className="block min-w-0 truncate text-left text-brand-600 hover:underline dark:text-brand-400"
                title={fileName}
                data-no-row-click="true"
              >
                {fileName}
              </button>
            </div>
          );
        },
      },
      { field: "state",            headerName: "State",       visible: true, minWidth: 160, valueFormatter: (params) => params.value ?? "-" },
      {
        field: "created_at",
        headerName: "Imported At",
        visible: true,
        minWidth: 180,
        valueFormatter: (params) =>
          params.value ? new Date(params.value).toLocaleString() : "-",
      },
      { field: "created_by_name", headerName: "Imported By", visible: true, minWidth: 180 },
      { field: "contact_count",   headerName: "Contacts",    visible: true, minWidth: 120 },
      { field: "lead_count",      headerName: "Leads",       visible: true, minWidth: 120 },
    ],
    [navigate],
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {showAnalytics && (
        <CommonFilterPanel
          open={showFilterPanel}
          onClose={handlePanelClose}
          filterFields={STATE_ANALYTICS_FILTER_FIELDS}
          filters={panelFilters}
          onFiltersChange={handleFiltersChange}
          onApplyFilters={handleApplyFilters}
          onClearFilters={handleClearFilters}
          entityKey="importFileStateAnalytics"
          title="Filter Analytics"
        />
      )}

      {/* Header card */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
        <div className="flex w-full items-center justify-between gap-2">

          {/* Search — left, grows */}
          <CommonToolbar
            search={search}
            onSearchChange={(v) => { setSearch(v); setPage(1); }}
            placeholder="Search files"
            actions={[]}
          />

          {/* Desktop: analytics + filter + import — right */}
          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            {showAnalytics && (
              <button
                type="button"
                onClick={() => setShowFilterPanel(true)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  activeFilterCount > 0
                    ? "border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-300"
                    : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800"
                }`}
              >
                <FilterIcon className="h-4 w-4" />
                {activeFilterCount > 0 ? `Filter (${activeFilterCount})` : "Filter"}
              </button>
            )}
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
              Analytics
              <span className={`h-2 w-2 rounded-full transition-colors ${
                showAnalytics ? "bg-brand-500" : "bg-neutral-300 dark:bg-neutral-600"
              }`} />
            </button>
            {canDeleteFiles && selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setShowDeleteDialog(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-red-800 dark:bg-neutral-900 dark:text-red-400 dark:hover:bg-red-900/20"
              >
                <Trash2 className="h-4 w-4" />
                Delete ({selectedIds.length})
              </button>
            )}
            {canImportFiles && (
              <button
                type="button"
                onClick={() => setShowImportPanel(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
              >
                <Upload className="h-4 w-4" />
                Import File
              </button>
            )}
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
                  className="absolute z-[101] min-w-[200px] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-700 dark:bg-neutral-900"
                  style={{
                    top: (mobileMenuBtnRef.current?.getBoundingClientRect().bottom ?? 0) + 8,
                    right: window.innerWidth - (mobileMenuBtnRef.current?.getBoundingClientRect().right ?? 0),
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Analytics toggle */}
                  <button
                    type="button"
                    onClick={() => { setShowAnalytics((v) => !v); setShowMobileMenu(false); }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    <BarChart2 className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
                    <span>Analytics</span>
                    <span className={`ml-auto h-2 w-2 rounded-full ${
                      showAnalytics ? "bg-brand-500" : "bg-neutral-300 dark:bg-neutral-600"
                    }`} />
                  </button>

                  {canDeleteFiles && selectedIds.length > 0 && (
                    <>
                      <div className="mx-4 border-t border-neutral-100 dark:border-neutral-800" />
                      <button
                        type="button"
                        onClick={() => { setShowDeleteDialog(true); setShowMobileMenu(false); }}
                        className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="h-4 w-4 shrink-0" />
                        <span>Delete ({selectedIds.length})</span>
                      </button>
                    </>
                  )}
                  {canImportFiles && (
                    <>
                      <div className="mx-4 border-t border-neutral-100 dark:border-neutral-800" />
                      <button
                        type="button"
                        onClick={() => { setShowImportPanel(true); setShowMobileMenu(false); }}
                        className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                      >
                        <Upload className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
                        <span>Import File</span>
                      </button>
                    </>
                  )}
                </div>
              </div>,
              document.body,
            )}
          </div>
        </div>
      </div>

      <StateAnalyticsSection filters={committedFilters} isVisible={showAnalytics} />

      <div className="min-h-0 flex-1">
        <CommonDataView
          key={`import-files-${page}-${pageSize}-${search}`}
          className="flex h-full min-h-0 flex-col"
          data={data?.items ?? []}
          loading={isLoading}
          entityKey="salesImportFiles"
          entityLabel="Import File"
          columns={columns}
          defaultColumns={columns}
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
          getRowId={(row: ImportFileItem) => row.id}
          onSelectionChanged={canDeleteFiles ? setSelectedIds : undefined}
        />
      </div>

      {canImportFiles ? (
        <SalesImportPanel open={showImportPanel} onClose={() => setShowImportPanel(false)} />
      ) : null}

      <ConfirmationDialog
        open={canDeleteFiles && showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={async () => {
          try {
            await bulkDeleteMutation.mutateAsync(selectedIds);
            setSelectedIds([]);
            setShowDeleteDialog(false);
          } catch {
            // errors are toasted in the mutation
          }
        }}
        title="Delete import files?"
        message={`This will permanently delete ${selectedIds.length} import file(s) and all their associated contacts. This action cannot be undone.`}
        confirmText="Delete"
        type="danger"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  );
};

export default ImportFilesPage;
