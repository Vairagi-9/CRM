import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { List, Search, Plus, Columns2, FilterIcon, LayoutGrid } from "lucide-react";
import { useNavigate } from "react-router-dom";
import CommonTable from "@/components/core/table/CommonTable";
import CommonCardList from "@/components/core/table/CommonCardList";
import CommonPagination from "@/components/core/table/CommonPagination";
import CommonFilterPanel, { type FilterValues, TODAY_INPUT_DATE } from "@/components/core/table/CommonFilterPanel";
import Button from "@/components/common/Button";
import ModuleViewToggle from "@/components/common/ModuleViewToggle";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import Skeleton from "@/components/common/Skeleton";
import { useWindowSize } from "usehooks-ts";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  type CompanyFilters,
  clearCompanyDelete,
  closeCompanyFilterPanel,
  openCompanyCreate,
  openCompanyEdit,
  openCompanyFilterPanel,
  requestCompanyDelete,
  resetCompanyFilters,
  setCompanyFilters,
  setCompanyPage,
  setCompanyPageSize,
  setCompanySearch,
  setCompanyView,
} from "@/store/companySlice";
import { useGridTheme } from "@/store/useGridTheme";
import {
  useDeleteCompanyMutation,
  useGetCompaniesQuery,
  type ApiCompanyListItem,
} from "@/services/operations/company/api";
import { getCompanyColumns } from "./companyColumns";
import type { CommonColumnConfig } from "@/components/core/table/CommonColumnSelectorPanel";
import CompanyFormPanelHost from "./CompanyFormPanelHost";
import { useListCardViewportSync } from "@/hooks/useViewportPrimaryViewSync";

type CompanyRow = {
  id: string;
  name: string;
  createdBy: string;
  createdById: string;
  updatedBy: string;
  updatedById: string;
  projectsCount: number;
  primaryProject: string;
  /** First project in list — used to link "Primary Project" to `/projects/:id`. */
  primaryProjectId: string;
  projectStages: string;
  projectNames: string;
};

const hasCompanyPermission = (
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
  permission: "company:read" | "company:create" | "company:update" | "company:delete",
) =>
  Boolean(
    currentUserRole === "super_admin" ||
      permissions?.includes("*") ||
      permissions?.includes("company:manage") ||
      permissions?.includes(permission),
  );

const canAccessCompanyModule = (
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
) => hasCompanyPermission(currentUserRole, permissions, "company:read");

const mapCompanyListItem = (company: ApiCompanyListItem): CompanyRow => {
  const projectNames = company.projects
    .map((project) => project.project_name)
    .filter(Boolean) as string[];

  const projectStages = Array.from(
    new Set(
      company.projects
        .map((project) => project.project_stage)
        .filter(Boolean) as string[],
    ),
  );

  const firstProject = company.projects[0];

  return {
    id: company.company_id || company.id || "",
    name: company.company_name || company.name || "—",
    createdBy: company.created_by_name || "—",
    createdById: company.created_by || "",
    updatedBy: company.updated_by_name || "—",
    updatedById: company.updated_by || "",
    projectsCount: Math.max(Number(company.projects_count ?? 0), company.projects.length),
    primaryProject: projectNames[0] ?? "—",
    primaryProjectId: firstProject?.project_id ?? "",
    projectStages: projectStages.length ? projectStages.join(", ") : "—",
    projectNames: projectNames.length ? projectNames.join(", ") : "—",
  };
};

const CompanyCardSkeletonList = () => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {Array.from({ length: 6 }).map((_, index) => (
      <div
        key={index}
        className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800">
          <div className="space-y-2">
            <Skeleton className="h-5 w-36 rounded-full dark:bg-neutral-800" />
            <Skeleton className="h-3.5 w-24 rounded-full dark:bg-neutral-800" />
          </div>
          <Skeleton className="h-8 w-8 rounded-xl dark:bg-neutral-800" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-16 rounded-full dark:bg-neutral-800" />
            <Skeleton className="h-5 w-20 rounded-full dark:bg-neutral-800" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20 rounded-full dark:bg-neutral-800" />
            <Skeleton className="h-5 w-28 rounded-full dark:bg-neutral-800" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Skeleton className="h-3 w-24 rounded-full dark:bg-neutral-800" />
            <Skeleton className="h-4 w-full rounded-full dark:bg-neutral-800" />
            <Skeleton className="h-4 w-4/5 rounded-full dark:bg-neutral-800" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

const CompanyTableSkeleton = () => (
  <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
    <div className="grid grid-cols-[1.1fr_0.6fr_0.9fr_0.9fr_1.1fr_0.4fr] gap-4 border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
      <Skeleton className="h-4 w-24 rounded-full dark:bg-neutral-800" />
      <Skeleton className="h-4 w-16 rounded-full dark:bg-neutral-800" />
      <Skeleton className="h-4 w-24 rounded-full dark:bg-neutral-800" />
      <Skeleton className="h-4 w-20 rounded-full dark:bg-neutral-800" />
      <Skeleton className="h-4 w-28 rounded-full dark:bg-neutral-800" />
      <Skeleton className="h-4 w-14 rounded-full dark:bg-neutral-800" />
    </div>
    <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="grid grid-cols-[1.1fr_0.6fr_0.9fr_0.9fr_1.1fr_0.4fr] gap-4 px-5 py-5"
        >
          <div className="space-y-2">
            <Skeleton className="h-5 w-40 rounded-full dark:bg-neutral-800" />
            <Skeleton className="h-3.5 w-28 rounded-full dark:bg-neutral-800" />
          </div>
          <Skeleton className="h-7 w-14 rounded-full dark:bg-neutral-800" />
          <Skeleton className="h-4 w-28 rounded-full dark:bg-neutral-800" />
          <Skeleton className="h-4 w-20 rounded-full dark:bg-neutral-800" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-full rounded-full dark:bg-neutral-800" />
            <Skeleton className="h-4 w-4/5 rounded-full dark:bg-neutral-800" />
          </div>
          <Skeleton className="h-9 w-9 rounded-xl dark:bg-neutral-800" />
        </div>
      ))}
    </div>
  </div>
);

const CompanyPageToolbarSkeleton = () => (
  <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 lg:flex-row lg:items-center lg:justify-between">
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      <Skeleton className="h-11 flex-1 rounded-xl dark:bg-neutral-800 xl:max-w-[360px]" />
      <Skeleton className="h-10 w-24 rounded-xl dark:bg-neutral-800" />
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-xl border border-neutral-200 p-1 dark:border-neutral-800">
        <Skeleton className="h-9 w-24 rounded-lg dark:bg-neutral-800" />
        <Skeleton className="ml-1 h-9 w-24 rounded-lg dark:bg-neutral-800" />
      </div>
      <Skeleton className="h-10 w-32 rounded-xl dark:bg-neutral-800" />
    </div>
  </div>
);

const CompanyListPageSkeleton = () => (
  <div className="flex flex-col gap-6 pb-6 text-neutral-900 outline-none dark:text-neutral-100">
    <CompanyPageToolbarSkeleton />
    <CompanyTableSkeleton />
  </div>
);

const CompanyCardPageSkeleton = () => (
  <div className="flex flex-col gap-6 pb-6 text-neutral-900 outline-none dark:text-neutral-100">
    <CompanyPageToolbarSkeleton />
    <CompanyCardSkeletonList />
  </div>
);

const defaultCompanyFilters: CompanyFilters = {
  state: "",
  has_projects: "",
  start_date: "",
  end_date: "",
  sortBy: "created_at",
  sortOrder: "desc",
};
const COMPANY_TABLE_ENTITY_KEY = "Company";

const isMobileViewport = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;


const getCompanyTableColumnsKey = (entityKey: string) => `${entityKey}TableColumns`;
const getCompanyTableColumnOrderKey = (entityKey: string) =>
  `${entityKey}TableColumnOrder`;
const getCompanyTableColumnWidthKey = (entityKey: string) =>
  `${entityKey}TableColumnWidths`;

const restoreCompanyColumns = (
  baseColumns: CommonColumnConfig[],
  entityKey: string,
): CommonColumnConfig[] => {
  if (typeof window === "undefined") {
    return baseColumns.map((column) => ({ ...column }));
  }

  let restoredColumns = baseColumns.map((column) => ({ ...column }));

  try {
    const savedVisibility = window.localStorage.getItem(
      getCompanyTableColumnsKey(entityKey),
    );
    if (savedVisibility) {
      const parsedVisibility = JSON.parse(savedVisibility) as Array<{
        field: string;
        visible: boolean;
      }>;
      const visibilityMap = new Map(
        parsedVisibility.map(({ field, visible }) => [field, visible]),
      );
      restoredColumns = restoredColumns.map((column) =>
        visibilityMap.has(column.field)
          ? { ...column, visible: visibilityMap.get(column.field) ?? column.visible }
          : column,
      );
    }
  } catch {
    // Ignore invalid saved visibility.
  }

  try {
    const savedOrder = window.localStorage.getItem(
      getCompanyTableColumnOrderKey(entityKey),
    );
    if (savedOrder) {
      const parsedOrder = JSON.parse(savedOrder) as string[];
      const columnMap = new Map(
        restoredColumns.map((column) => [column.field, column]),
      );
      const orderedColumns = parsedOrder
        .map((field) => columnMap.get(field))
        .filter((column): column is CommonColumnConfig => Boolean(column));
      const missingColumns = restoredColumns.filter(
        (column) => !parsedOrder.includes(column.field),
      );
      restoredColumns = [...orderedColumns, ...missingColumns];
    }
  } catch {
    // Ignore invalid saved order.
  }

  return restoredColumns;
};

const Company = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const authState = useAppSelector((state) => state.auth);
  const {
    page,
    pageSize,
    search,
    view,
    deletingCompanyId,
    filterPanelOpen,
    filters,
  } = useAppSelector((state) => state.company);
  const [debouncedSearch, setDebouncedSearch] = useState(() => search);
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<string[]>([]);
  const [bulkCompanyDeleteOpen, setBulkCompanyDeleteOpen] = useState(false);
  const appliedSearchRef = useRef(search);
  const columnPanelRef = useRef<{ openPanel: () => void }>(null);
  const { width: windowWidth } = useWindowSize();
  const currentUserRole = authState.user?.role ?? null;
  const permissions = authState.permissions ?? authState.user?.permissions ?? [];
  const { gridTheme } = useGridTheme();
  const deleteCompanyMutation = useDeleteCompanyMutation();
  const isPermissionsReady = authState.permissions !== null || Array.isArray(authState.user?.permissions);
  const canReadCompanies = canAccessCompanyModule(currentUserRole, permissions);
  const canCreateCompany = hasCompanyPermission(currentUserRole, permissions, "company:create");
  const canUpdateCompany = hasCompanyPermission(currentUserRole, permissions, "company:update");
  const canDeleteCompany = hasCompanyPermission(currentUserRole, permissions, "company:delete");
  const isReadOnlyCompanyAccess =
    canReadCompanies && !canCreateCompany && !canUpdateCompany && !canDeleteCompany;

  const canViewProject =
    currentUserRole === "super_admin" ||
    permissions.includes("*") ||
    permissions.includes("project:read:all") ||
    permissions.includes("project:read:assigned") ||
    permissions.includes("project:read:own");

  const applyCompanyViewFromViewport = useCallback(
    (next: "list" | "card") => {
      dispatch(setCompanyView(next));
    },
    [dispatch],
  );
  useListCardViewportSync(applyCompanyViewFromViewport);

  const sortBy =
    filters.sortBy === "created_at" ||
    filters.sortBy === "updated_at" ||
    filters.sortBy === "name" ||
    filters.sortBy === "city" ||
    filters.sortBy === "state"
      ? filters.sortBy
      : "created_at";
  const sortOrder = filters.sortOrder === "desc" ? "desc" : "asc";
  const state = typeof filters.state === "string" ? filters.state : "";
  const hasProjects =
    filters.has_projects === "true" || filters.has_projects === "false"
      ? filters.has_projects
      : "";
  const startDate = typeof filters.start_date === "string" ? filters.start_date : "";
  const endDate = typeof filters.end_date === "string" ? filters.end_date : "";

  const { data, isLoading } = useGetCompaniesQuery(page, pageSize, {
    search: debouncedSearch,
    state,
    has_projects: hasProjects,
    start_date: startDate,
    end_date: endDate,
    sortBy,
    sortOrder,
  }, isPermissionsReady && canReadCompanies);
  const companies = data?.data ?? [];
  const total = data?.meta?.pagination?.total ?? 0;
  const totalPages = data?.meta?.pagination?.totalPages ?? Math.max(1, Math.ceil(total / pageSize));
  const companyRows: CompanyRow[] = companies.map(mapCompanyListItem);

  const handleEditCompany = useCallback((companyId: string) => {
    if (!canUpdateCompany) return;
    dispatch(openCompanyEdit(companyId));
  }, [canUpdateCompany, dispatch]);

  const handleDeleteCompany = useCallback((companyId: string) => {
    if (!canDeleteCompany) return;
    dispatch(requestCompanyDelete(companyId));
  }, [canDeleteCompany, dispatch]);

  const handleOpenCompanyDetails = useCallback((companyId: string) => {
    if (!canReadCompanies) return;
    navigate(`/companies/${companyId}`);
  }, [canReadCompanies, navigate]);

  const companyColumns = useMemo(
    () =>
      getCompanyColumns(
        handleOpenCompanyDetails,
        canUpdateCompany ? handleEditCompany : null,
        canDeleteCompany ? handleDeleteCompany : null,
        canViewProject,
      ),
    [
      canDeleteCompany,
      canUpdateCompany,
      canViewProject,
      handleDeleteCompany,
      handleEditCompany,
      handleOpenCompanyDetails,
    ],
  );

  const [columns, setColumns] = useState<CommonColumnConfig[]>(() =>
    restoreCompanyColumns(companyColumns, COMPANY_TABLE_ENTITY_KEY),
  );

  useEffect(() => {
    setColumns(restoreCompanyColumns(companyColumns, COMPANY_TABLE_ENTITY_KEY));
  }, [companyColumns]);

  const effectiveColumns = useMemo(() => {
    const nextColumns = columns.map((column, index) => {
      if (index === 0) {
        return { ...column, pinned: windowWidth < 768 ? undefined : "left" };
      }

      if (windowWidth < 768 && "pinned" in column) {
        return { ...column, pinned: undefined };
      }

      return column;
    });

    return nextColumns;
  }, [columns, windowWidth]);

  const handleColumnsChange = useCallback((nextColumns: CommonColumnConfig[]) => {
    setColumns(nextColumns);

    if (typeof window === "undefined") return;

    window.localStorage.setItem(
      getCompanyTableColumnsKey(COMPANY_TABLE_ENTITY_KEY),
      JSON.stringify(
        nextColumns.map(({ field, visible }) => ({
          field,
          visible,
        })),
      ),
    );
    window.localStorage.setItem(
      getCompanyTableColumnOrderKey(COMPANY_TABLE_ENTITY_KEY),
      JSON.stringify(nextColumns.map((column) => column.field)),
    );
  }, []);

  const resetColumns = useCallback(() => {
    setColumns(companyColumns.map((column) => ({ ...column })));

    if (typeof window === "undefined") return;

    window.localStorage.removeItem(
      getCompanyTableColumnsKey(COMPANY_TABLE_ENTITY_KEY),
    );
    window.localStorage.removeItem(
      getCompanyTableColumnOrderKey(COMPANY_TABLE_ENTITY_KEY),
    );
    window.localStorage.removeItem(
      getCompanyTableColumnWidthKey(COMPANY_TABLE_ENTITY_KEY),
    );
  }, [companyColumns]);

  const companyFilterFields = [
    {
      key: "state",
      label: "State",
      type: "text" as const,
      placeholder: "Filter by state...",
    },
    {
      key: "has_projects",
      label: "Projects",
      type: "select" as const,
      options: [
        { value: "", label: "All Companies" },
        { value: "true", label: "Has Projects" },
        { value: "false", label: "Without Projects" },
      ],
    },
    {
      key: "start_date",
      label: "Created From",
      type: "date" as const,
      max: () => TODAY_INPUT_DATE,
    },
    {
      key: "end_date",
      label: "Created To",
      type: "date" as const,
      min: (filters: FilterValues) => filters.start_date || undefined,
      max: () => TODAY_INPUT_DATE,
    },
    {
      key: "sortBy",
      label: "Sort By",
      type: "select" as const,
      options: [
        { value: "name", label: "Name" },
        { value: "city", label: "City" },
        { value: "state", label: "State" },
        { value: "created_at", label: "Created At" },
        { value: "updated_at", label: "Updated At" },
      ],
    },
    {
      key: "sortOrder",
      label: "Sort Order",
      type: "select" as const,
      options: [
        { value: "asc", label: "Ascending" },
        { value: "desc", label: "Descending" },
      ],
    },
  ];

  useEffect(() => {
    if (search === appliedSearchRef.current) {
      return;
    }

    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      appliedSearchRef.current = search;
      setSelectedCompanyIds([]);
      dispatch(setCompanyPage(1));
    }, 400);

    return () => clearTimeout(timer);
  }, [dispatch, search]);

  if (!isPermissionsReady) {
    return isMobileViewport() || view === "card" ? (
      <CompanyCardPageSkeleton />
    ) : (
      <CompanyListPageSkeleton />
    );
  }

  if (!canReadCompanies) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-700">
        You do not have permission to view companies.
      </div>
    );
  }

  return (
    <div className="flex h-full max-h-full min-h-0 flex-col gap-1 overflow-hidden text-neutral-900 outline-none dark:text-neutral-100">
      <div className="flex shrink-0 flex-col gap-4 py-1 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="min-w-[240px] flex-1 xl:max-w-[360px]">
            <div className="relative">
              <input
                type="text"
                placeholder="Search companies..."
                value={search}
                onChange={(event) => {
                  setSelectedCompanyIds([]);
                  dispatch(setCompanySearch(event.target.value));
                }}
                className="input h-10 rounded-xl pl-10 pr-3 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500"
              />
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500 dark:text-neutral-400" />
            </div>
          </div>

         
          {isReadOnlyCompanyAccess ? (
            <div className="inline-flex h-10 items-center rounded-xl border border-amber-200 bg-amber-50 px-4 text-[13px] font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              Read-only access
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
   
            {canCreateCompany ? (
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                dispatch(openCompanyCreate());
              }}
            >
              <Plus className="h-4 w-4" />
              New Company
            </Button>
          ) : null}

           <Button
            type="button"
            variant="outline"
            onClick={() => dispatch(openCompanyFilterPanel())}
          >
            <FilterIcon className="h-4 w-4"/>
            Filters
          </Button>
                {view === "list" ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => columnPanelRef.current?.openPanel()}
            >
              <Columns2 className="h-4 w-4" />
              Columns
            </Button>
          ) : null}
                 {canDeleteCompany && selectedCompanyIds.length > 0 ? (
           
              <Button
                type="button"
                variant="danger"
                loading={deleteCompanyMutation.isPending}
                onClick={() => setBulkCompanyDeleteOpen(true)}
              >
                Delete 
              </Button>
          ) : null}
          <ModuleViewToggle
            options={[
              { key: "list", label: "", icon: <List className="h-4 w-4" /> },
              { key: "card", label: "", icon: <LayoutGrid className="h-4 w-4" /> },
            ]}
            value={view}
            onChange={(nextView) => {
              setSelectedCompanyIds([]);
              dispatch(setCompanyView(nextView));
            }}
          />
        
    
        </div>
      </div>

      <div
        className={`flex min-h-0 flex-1 flex-col overflow-hidden p-1 ${gridTheme}`}
      >
        {view === "list" && isLoading && companyRows.length === 0 ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <CompanyListPageSkeleton />
          </div>
        ) : view === "list" ? (
          <CommonTable
            key={`${page}-${pageSize}`}
            entityKey={COMPANY_TABLE_ENTITY_KEY}
            refColumnPanel={columnPanelRef}
            columns={effectiveColumns}
            defaultColumns={companyColumns}
            columnSelectorTitle="Company Columns"
            data={companyRows}
            loading={isLoading}
            onSelectionChanged={setSelectedCompanyIds}
            className="company-table inventory-table-surface"
            onColumnsChange={handleColumnsChange}
            onResetColumns={resetColumns}
            getRowId={(params: { data: CompanyRow }) => params.data.id}
            page={page}
            pageSize={pageSize}
            total={total}
            totalPages={totalPages}
            pageSizeOptions={[50]}
            showPageSizeSelector={false}
            onPageChange={(newPage: number, newPageSize?: number) => {
              setSelectedCompanyIds([]);
              dispatch(setCompanyPage(newPage));
              if (newPageSize) dispatch(setCompanyPageSize(newPageSize));
            }}
          />
        ) : isLoading && companyRows.length === 0 ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <CompanyCardPageSkeleton />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
            <div className="min-h-0 flex-1 overflow-y-auto">
              <CommonCardList
                data={companyRows}
                columns={columns.filter((column) => column.visible)}
                loading={isLoading}
                getRowId={(row: CompanyRow) => row.id}
                onRowClick={canReadCompanies ? (row: CompanyRow) => handleOpenCompanyDetails(row.id) : undefined}
                entityLabel="Company"
                // Pagination rendered below with Company-specific options
                onPageChange={undefined}
              />
            </div>
            <CommonPagination
              page={page}
              pageSize={pageSize}
              total={total}
              totalPages={totalPages}
              pageSizeOptions={[50]}
              showPageSizeSelector={false}
              onPageChange={(newPage: number, newPageSize: number) => {
                setSelectedCompanyIds([]);
                dispatch(setCompanyPage(newPage));
                dispatch(setCompanyPageSize(newPageSize));
              }}
              className="shrink-0 card bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300"
            />
          </div>
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(deletingCompanyId)}
        onClose={() => {
          if (!deleteCompanyMutation.isPending) {
            dispatch(clearCompanyDelete());
          }
        }}
        onConfirm={() => {
          if (!deletingCompanyId) return;

          deleteCompanyMutation.mutate(deletingCompanyId, {
            onSuccess: () => {
              dispatch(clearCompanyDelete());
            },
          });
        }}
        title="Delete company?"
        message="This will remove the company from the active list. You can’t undo this from the company screen."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteCompanyMutation.isPending}
      />
      <ConfirmationDialog
        open={bulkCompanyDeleteOpen}
        onClose={() => {
          if (!deleteCompanyMutation.isPending) {
            setBulkCompanyDeleteOpen(false);
          }
        }}
        onConfirm={() => {
          if (selectedCompanyIds.length === 0) return;

          deleteCompanyMutation.mutate(selectedCompanyIds, {
            onSuccess: () => {
              setSelectedCompanyIds([]);
              setBulkCompanyDeleteOpen(false);
            },
          });
        }}
        title="Delete selected companies?"
        message={`This will delete ${selectedCompanyIds.length} selected compan${selectedCompanyIds.length === 1 ? "y" : "ies"} from the current list.`}
        confirmText="Delete Selected"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteCompanyMutation.isPending}
      />

      <CommonFilterPanel
        open={filterPanelOpen}
        onClose={() => dispatch(closeCompanyFilterPanel())}
        filterFields={companyFilterFields}
        filters={filters as unknown as FilterValues}
        onFiltersChange={(nextFilters) => {
          setSelectedCompanyIds([]);
          dispatch(setCompanyFilters(nextFilters as unknown as CompanyFilters));
        }}
        onApplyFilters={() => {
          setSelectedCompanyIds([]);
          dispatch(setCompanyPage(1));
        }}
        onClearFilters={() => {
          setSelectedCompanyIds([]);
          dispatch(resetCompanyFilters());
          dispatch(setCompanyPage(1));
        }}
        title="Company Filters"
        entityKey="Company"
        defaultFilters={defaultCompanyFilters as unknown as FilterValues}
      />
      <CompanyFormPanelHost />
    </div>
  );
};

export default Company;
