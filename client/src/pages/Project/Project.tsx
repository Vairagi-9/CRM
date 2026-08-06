import { useEffect, useMemo, useRef, useState, useCallback, type MutableRefObject, type ReactNode } from "react";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import { createPortal } from "react-dom";
import CommonTable from "@/components/core/table/CommonTable";
import CommonCardList from "@/components/core/table/CommonCardList";
import type { CommonColumnConfig } from "@/components/core/table/CommonColumnSelectorPanel";
import { getProjectColumns, type ProjectRow } from "./projectColumns";
import {
  List,
  LayoutGrid,
  Plus,
  Search,
  Columns2,
  Columns3,
  ArrowDownToLine,
  FilterIcon,
  MoreVertical,
} from "lucide-react";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import ModuleViewToggle from "@/components/common/ModuleViewToggle";
import { useGridTheme } from "@/store/useGridTheme";
import { ProjectSkeleton } from "./ProjectSkeleton";
import SidePanel from "../../components/common/SidePanel";
import ProjectForm from "../../components/form/project/ProjectFrom"; // note: your file is named ProjectFrom (typo)
import EditProjectForm from "../../components/form/project/EditProjectForm";
import CommonFilterPanel, {
  type FilterFieldConfig,
  type FilterValues,
  TODAY_INPUT_DATE,
} from "@/components/core/table/CommonFilterPanel";
import {
  loadProjectStageOptions,
  loadUserOptions,
  useDeleteProjectMutation,
  useGetProjectsQuery,
} from "@/services/operations/project/api";
import { getCompanyOptions } from "@/services/operations/company/api";
import { getIndianStateOptions } from "@/utils/indianStates";
import { useSelector } from "react-redux";
import ProjectBoardView from "./ProjectBoardView";
import ProjectImportPanel from "./ProjectImportPanel";

export interface ProjectType {
  id: string;
  company_id?: string;
  createdById?: string;
  updatedById?: string;
  name?: string;
  company_name?: string;
  stageName?: string;
  stages?: Array<{
    id: string;
    name: string;
    order_number: number;
  }>;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  contact?: string;
  state?: string;
  city?: string;
  updatedBy?: string;
  acCapacity?: string;
  dcCapacity?: string;
  epc?: string;
  project_type_name?: string;
  project_subtype_name?: string;
  contacts?: Array<{
    id: string;
    fullName: string;
  }>;
}

type RawProject = {
  id: string;
  name: string;
  company_name?: string | null;
  stage_id: string;
  stage_name?: string;
  stage_ids?: string[];
  stages?: Array<{
    id: string;
    name: string;
    order_number: number;
  }>;
  created_by?: string;
  created_by_name?: string;
  updated_by?: string;
  updated_by_name?: string;
  state?: string | null;
  city?: string | null;
  ac_capacity?: string | null;
  dc_capacity?: string | null;
  epc?: string | null;
  project_type_name?: string | null;
  project_subtype_name?: string | null;
  updated_at?: string | null;
  created_at: string;
  contacts?: Array<{
    id: string;
    name?: string | null;
  }>;
  company_id: string;
};

type ProjectAuthState = {
  auth?: {
    user?: {
      role?: string;
    };
    permissions?: string[];
  };
};

type SelectOption = {
  label: string;
  value: string;
};

const PROJECT_VIEW_STORAGE_KEY = "project-view-preference";
const getProjectTableColumnOrderKey = (entity: string) => `${entity}TableColumnOrder`;
const getProjectTableColumnsKey = (entity: string) => `${entity}TableColumns`;

const priorityOptions = [
  { label: "High", value: "high" },
  { label: "Medium", value: "medium" },
  { label: "Low", value: "low" },
];

const applySavedProjectColumnOrder = (
  nextColumns: CommonColumnConfig[],
  entityKey: string,
) => {
  if (typeof window === "undefined") return nextColumns;

  try {
    // Restore visibility
    const savedVisibility = window.localStorage.getItem(getProjectTableColumnsKey(entityKey));
    let columns = nextColumns;
    if (savedVisibility) {
      const parsed: Array<{ field: string; visible: boolean }> = JSON.parse(savedVisibility);
      columns = nextColumns.map((col) => {
        const saved = parsed.find((s) => s.field === col.field);
        return saved ? { ...col, visible: saved.visible } : col;
      });
    }

    // Restore order
    const savedOrder = window.localStorage.getItem(getProjectTableColumnOrderKey(entityKey));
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
    return nextColumns;
  }
};

const getInitialProjectView = (): "list" | "card" | "board" => {
  if (typeof window === "undefined") {
    return "board";
  }

  if (window.innerWidth < 768) {
    return "card";
  }

  const storedView = window.localStorage.getItem(PROJECT_VIEW_STORAGE_KEY);
  if (storedView === "list" || storedView === "card" || storedView === "board") {
    return storedView;
  }

  return "board";
};

const Project = () => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const { gridTheme, gridOptions } = useGridTheme();
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [view, setView] = useState<"list" | "card" | "board">(getInitialProjectView);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === "undefined" ? true : window.matchMedia("(min-width: 768px)").matches,
  );
  const viewTabs = useMemo(() => {
    const tabs: { key: "list" | "card" | "board"; label: string; icon: ReactNode }[] = [];
    tabs.push({ key: "list", label: "", icon: <List className="w-4 h-4" /> });
    tabs.push({ key: "card", label: "", icon: <LayoutGrid className="w-4 h-4" /> });
    tabs.push({ key: "board", label: "", icon: <Columns3 className="w-4 h-4" /> });
    return tabs;
  }, []);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [pinActionsColumn, setPinActionsColumn] = useState(
    () => typeof window === "undefined" || window.innerWidth >= 768,
  );

  // State for filters
  const [timeFilter, setTimeFilter] = useState<"all" | "month" | "week">("all");
  const [stageFilter, setStageFilter] = useState<SelectOption | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  const [companyFilter, setCompanyFilter] = useState<SelectOption | null>(null);
  const [stateFilter, setStateFilter] = useState<SelectOption | null>(null);
  const [cityFilter, setCityFilter] = useState("");
  const [acCapacityFilter, setAcCapacityFilter] = useState("");
  const [dcCapacityFilter, setDcCapacityFilter] = useState("");
  const [epcFilter, setEpcFilter] = useState("");
  const [createdByFilter, setCreatedByFilter] = useState<SelectOption | null>(null);
  const [updatedByFilter, setUpdatedByFilter] = useState<SelectOption | null>(null);
  const [assignedUsersFilter, setAssignedUsersFilter] = useState<SelectOption[]>([]);
  const [createdAtFrom, setCreatedAtFrom] = useState("");
  const [createdAtTo, setCreatedAtTo] = useState("");
  const [updatedAtFrom, setUpdatedAtFrom] = useState("");
  const [updatedAtTo, setUpdatedAtTo] = useState("");

  // Map UI to backend expected values
  const createdPeriod =
    timeFilter === "month"
      ? "this_month"
      : timeFilter === "week"
        ? "this_week"
        : undefined;

  // Fetch data with filters
  const shouldFetchProjectList = view !== "board";

  const { data, isLoading } = useGetProjectsQuery({
    page,
    limit: pageSize,
    search: debouncedSearch,
    stageId: stageFilter?.value || undefined,
    priority: priorityFilter || undefined,
    companyId: companyFilter?.value || undefined,
    state: stateFilter?.value || undefined,
    city: cityFilter || undefined,
    acCapacity: acCapacityFilter || undefined,
    dcCapacity: dcCapacityFilter || undefined,
    epc: epcFilter || undefined,
    createdBy: createdByFilter?.value || undefined,
    updatedBy: updatedByFilter?.value || undefined,
    createdPeriod,
    createdAtFrom: createdAtFrom || undefined,
    createdAtTo: createdAtTo || undefined,
    updatedAtFrom: updatedAtFrom || undefined,
    updatedAtTo: updatedAtTo || undefined,
    assignedToIds: assignedUsersFilter.map((userOption) => userOption.value),
    enabled: shouldFetchProjectList,
  });

  const projects: RawProject[] = data?.data ?? [];
  const total = data?.meta?.pagination?.total ?? 0;
  const totalPages = data?.meta?.pagination?.totalPages ?? 1;
  const shouldShowInitialSkeleton = isLoading && !data;

  const projectData: ProjectType[] = projects.map((p) => ({
    id: p.id,
    company_id: p.company_id,
    createdById: p.created_by,
    updatedById: p.updated_by,
    name: p.name,
    company_name: p.company_name || "-",
    stageName: p.stage_name || "-",
    stages: p.stages || [],
    createdAt: new Date(p.created_at).toLocaleString("en-GB", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }),
    updatedAt: p.updated_at
      ? new Date(p.updated_at).toLocaleString("en-GB", {
          day: "numeric",
          month: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      : "-",
    createdBy: p.created_by_name,
    contact:
      p.contacts
        ?.map((contact) => (contact.name ?? "").trim())
        .filter(Boolean)
        .join(", ") || "-",
    contacts:
      p.contacts
        ?.map((contact) => ({
          id: contact.id,
          fullName: (contact.name ?? "").trim(),
        }))
        .filter((contact) => contact.id && contact.fullName) || [],
    state: p.state || "-",
    city: p.city || "-",
    updatedBy: p.updated_by_name || "-",
    acCapacity: p.ac_capacity || "-",
    dcCapacity: p.dc_capacity || "-",
    project_type_name: p.project_type_name || "-",
    project_subtype_name: p.project_subtype_name || "-",
    epc: p.epc || "-",
  }));

  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [search, setSearch] = useState("");
  const [openPanel, setOpenPanel] = useState(false);
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [createFormKey, setCreateFormKey] = useState(0);
  const columnPanelRef = useRef<{ openPanel: () => void }>(null);
  const stageOptionsRef = useRef(new Map<string, SelectOption>());
  const companyOptionsRef = useRef(new Map<string, SelectOption>());
  const userOptionsRef = useRef(new Map<string, SelectOption>());
  const entityKey = "Project";
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );
  const user = useSelector((state: ProjectAuthState) => state.auth);
  const role = user?.user?.role;
  const permissions: string[] = user?.permissions || [];
  const canViewProjectDetails = role !== "client";
  const canEditProject =
    role === "super_admin" ||
    permissions.includes("*") ||
    permissions.includes("project:update:assigned") || 
    permissions.includes("project:update:own") ||
    permissions.includes("project:update:all")
  const canCreateProject =
    role === "super_admin" ||
    permissions.includes("*") ||
    permissions.includes("project:create");
  const canDeleteProject =
    role === "super_admin" ||
    permissions.includes("*") ||
    permissions.includes("project:delete");
  const { mutate: deleteProject, isPending: isDeletingProject } = useDeleteProjectMutation();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<ProjectRow | null>(null);

  // Edit handler – opens panel with the selected project
  const handleEdit = useCallback((project: ProjectRow) => {
    if (!canEditProject) return;

    setSelectedProjectId(project.id);
    setOpenPanel(true);
  }, [canEditProject]);

  const handleDelete = useCallback((project: ProjectRow) => {
    if (!canDeleteProject || isDeletingProject) return;
    setProjectToDelete(project);
    setDeleteDialogOpen(true);
  }, [canDeleteProject, isDeletingProject]);

  const handleConfirmDelete = useCallback(() => {
    if (!projectToDelete) return;
    deleteProject(
      { projectId: projectToDelete.id },
      { onSettled: () => { setDeleteDialogOpen(false); setProjectToDelete(null); } },
    );
  }, [projectToDelete, deleteProject]);

  // Columns state – now using the dynamic function
  const [columns, setColumns] = useState<CommonColumnConfig[]>(
    () =>
      applySavedProjectColumnOrder(
        getProjectColumns(
          handleEdit,
          canEditProject,
          handleDelete,
          canDeleteProject,
          canViewProjectDetails,
          pinActionsColumn,
        ),
        entityKey,
      ),
  );

  const handleColumnsChange = useCallback((updatedColumns: CommonColumnConfig[]) => {
    setColumns(updatedColumns);
    if (typeof window === "undefined") return;
    const toSave = updatedColumns.map(({ field, visible }) => ({ field, visible }));
    window.localStorage.setItem(getProjectTableColumnsKey(entityKey), JSON.stringify(toSave));
    window.localStorage.setItem(
      getProjectTableColumnOrderKey(entityKey),
      JSON.stringify(updatedColumns.map(({ field }) => field)),
    );
  }, [entityKey]);

  // Reset columns callback (for the column selector)
  const resetColumns = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(getProjectTableColumnOrderKey(entityKey));
      window.localStorage.removeItem(getProjectTableColumnsKey(entityKey));
    }

    setColumns(
      getProjectColumns(
        handleEdit,
        canEditProject,
        handleDelete,
        canDeleteProject,
        canViewProjectDetails,
        pinActionsColumn,
      ),
    );
  }, [
    canDeleteProject,
    canEditProject,
    canViewProjectDetails,
    entityKey,
    handleDelete,
    handleEdit,
    pinActionsColumn,
  ]);

  const handleClosePanel = () => {
    setOpenPanel(false);
    setSelectedProjectId(null);
  };

  const handleQuickTimeFilterChange = (nextFilter: "all" | "month" | "week") => {
    setTimeFilter(nextFilter);
    setCreatedAtFrom("");
    setCreatedAtTo("");
  };

  const handleResetDrawerFilters = () => {
    setTimeFilter("all");
    setStageFilter(null);
    setPriorityFilter("");
    setCompanyFilter(null);
    setStateFilter(null);
    setCityFilter("");
    setAcCapacityFilter("");
    setDcCapacityFilter("");
    setEpcFilter("");
    setCreatedByFilter(null);
    setUpdatedByFilter(null);
    setAssignedUsersFilter([]);
    setCreatedAtFrom("");
    setCreatedAtTo("");
    setUpdatedAtFrom("");
    setUpdatedAtTo("");
    setPage(1);
  };

  const loadDisplayOptions = useCallback(
    async (
      inputValue: string,
      loader: (input: string) => Promise<SelectOption[]>,
      cacheRef: MutableRefObject<Map<string, SelectOption>>,
    ) => {
      const options = await loader(inputValue);
      options.forEach((option) => cacheRef.current.set(option.label, option));
      return options.map((option) => ({ value: option.label, label: option.label }));
    },
    [],
  );

  const resolveDisplayOption = useCallback(
    async (
      label: string,
      loader: (input: string) => Promise<SelectOption[]>,
      cacheRef: MutableRefObject<Map<string, SelectOption>>,
      setter: (option: SelectOption | null) => void,
    ) => {
      if (!label) {
        setter(null);
        return;
      }

      const cached = cacheRef.current.get(label);
      if (cached) {
        setter(cached);
        return;
      }

      setter({ value: "", label });
      const options = await loader(label);
      options.forEach((option) => cacheRef.current.set(option.label, option));
      const resolved = options.find((option) => option.label === label) ?? options[0] ?? null;
      setter(resolved ? { value: resolved.value, label: resolved.label } : { value: "", label });
    },
    [],
  );

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Reset page when filters change
  useEffect(() => {
    // eslint-disable-next-line
    setPage(1);
  }, [
    stageFilter,
    priorityFilter,
    companyFilter,
    stateFilter,
    cityFilter,
    acCapacityFilter,
    dcCapacityFilter,
    epcFilter,
    createdByFilter,
    updatedByFilter,
    timeFilter,
    view,
    assignedUsersFilter,
    createdAtFrom,
    createdAtTo,
    updatedAtFrom,
    updatedAtTo,
  ]);

  useEffect(() => {
    // eslint-disable-next-line
    setColumns(
      applySavedProjectColumnOrder(
        getProjectColumns(
          handleEdit,
          canEditProject,
          handleDelete,
          canDeleteProject,
          canViewProjectDetails,
          pinActionsColumn,
        ),
        entityKey,
      ),
    );
  }, [
    canDeleteProject,
    canEditProject,
    canViewProjectDetails,
    entityKey,
    handleDelete,
    handleEdit,
    pinActionsColumn,
  ]);

  useEffect(() => {
    window.localStorage.setItem(PROJECT_VIEW_STORAGE_KEY, view);
  }, [view]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const handleChange = (event: MediaQueryListEvent) => {
      setIsDesktop(event.matches);
    };

    // eslint-disable-next-line
    setIsDesktop(mediaQuery.matches);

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

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const updatePinnedState = (matches: boolean) => {
      setPinActionsColumn(matches);
    };

    updatePinnedState(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      updatePinnedState(event.matches);
    };

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", handleChange);

      return () => {
        mediaQuery.removeEventListener("change", handleChange);
      };
    }

    mediaQuery.addListener(handleChange);

    return () => {
      mediaQuery.removeListener(handleChange);
    };
  }, []);

  const projectFilterValues: FilterValues = {
    stage: stageFilter?.label || "",
    createdAtFrom,
    createdAtTo,
    updatedAtFrom,
    updatedAtTo,
    priority: priorityFilter,
    company: companyFilter?.label || "",
    state: stateFilter?.label || "",
    city: cityFilter,
    acCapacity: acCapacityFilter,
    dcCapacity: dcCapacityFilter,
    epc: epcFilter,
    createdBy: createdByFilter?.label || "",
    updatedBy: updatedByFilter?.label || "",
    assignedUser: assignedUsersFilter[0]?.label || "",
  };

  const projectFilterFields = useMemo<FilterFieldConfig[]>(
    () => [
      {
        key: "stage",
        label: "Stage",
        type: "select",
        placeholder: "All Stages",
        asyncLoadOptions: (inputValue: string) =>
          loadDisplayOptions(inputValue, loadProjectStageOptions, stageOptionsRef),
      },
      {
        key: "company",
        label: "Company",
        type: "select",
        placeholder: "All Companies",
        asyncLoadOptions: (inputValue: string) =>
          loadDisplayOptions(inputValue, getCompanyOptions, companyOptionsRef),
      },
      {
        key: "state",
        label: "State",
        type: "select",
        placeholder: "All States",
        asyncLoadOptions: getIndianStateOptions,
      },
      { key: "city", label: "City", placeholder: "Enter city" },
      { key: "acCapacity", label: "AC Capacity", placeholder: "Enter AC capacity" },
      { key: "dcCapacity", label: "DC Capacity", placeholder: "Enter DC capacity" },
      { key: "epc", label: "EPC", placeholder: "Enter epc" },
      {
        key: "createdAtFrom",
        label: "Created From",
        type: "date",
        max: (filters: FilterValues) => filters.createdAtTo || TODAY_INPUT_DATE,
      },
      {
        key: "createdAtTo",
        label: "Created To",
        type: "date",
        min: (filters: FilterValues) => filters.createdAtFrom || undefined,
        max: TODAY_INPUT_DATE,
      },
      {
        key: "updatedAtFrom",
        label: "Updated From",
        type: "date",
        max: (filters: FilterValues) => filters.updatedAtTo || TODAY_INPUT_DATE,
      },
      {
        key: "updatedAtTo",
        label: "Updated To",
        type: "date",
        min: (filters: FilterValues) => filters.updatedAtFrom || undefined,
        max: TODAY_INPUT_DATE,
      },
      {
        key: "priority",
        label: "Priority",
        type: "select",
        placeholder: "All Priorities",
        asyncLoadOptions: async (inputValue: string) => {
          const query = inputValue.trim().toLowerCase();
          return query
            ? priorityOptions.filter((option) => option.label.toLowerCase().includes(query))
            : priorityOptions;
        },
      },
      {
        key: "createdBy",
        label: "Created By",
        type: "select",
        placeholder: "Created By",
        asyncLoadOptions: (inputValue: string) =>
          loadDisplayOptions(inputValue, loadUserOptions, userOptionsRef),
      },
      {
        key: "updatedBy",
        label: "Updated By",
        type: "select",
        placeholder: "Updated By",
        asyncLoadOptions: (inputValue: string) =>
          loadDisplayOptions(inputValue, loadUserOptions, userOptionsRef),
      },
      {
        key: "assignedUser",
        label: "Assigned User",
        type: "select",
        placeholder: "Assigned User",
        asyncLoadOptions: (inputValue: string) =>
          loadDisplayOptions(inputValue, loadUserOptions, userOptionsRef),
      },
    ],
    [loadDisplayOptions],
  );

  const handleProjectPanelFiltersChange = (nextFilters: FilterValues) => {
    void resolveDisplayOption(nextFilters.stage, loadProjectStageOptions, stageOptionsRef, setStageFilter);
    setPriorityFilter(nextFilters.priority || "");
    void resolveDisplayOption(nextFilters.company, getCompanyOptions, companyOptionsRef, setCompanyFilter);
    setStateFilter(nextFilters.state ? { value: nextFilters.state, label: nextFilters.state } : null);
    setCityFilter(nextFilters.city || "");
    setAcCapacityFilter(nextFilters.acCapacity || "");
    setDcCapacityFilter(nextFilters.dcCapacity || "");
    setEpcFilter(nextFilters.epc || "");
    void resolveDisplayOption(nextFilters.createdBy, loadUserOptions, userOptionsRef, setCreatedByFilter);
    void resolveDisplayOption(nextFilters.updatedBy, loadUserOptions, userOptionsRef, setUpdatedByFilter);
    void resolveDisplayOption(nextFilters.assignedUser, loadUserOptions, userOptionsRef, (option) => {
      setAssignedUsersFilter(option ? [option] : []);
    });
    setCreatedAtFrom(nextFilters.createdAtFrom || "");
    setCreatedAtTo(nextFilters.createdAtTo || "");
    setUpdatedAtFrom(nextFilters.updatedAtFrom || "");
    setUpdatedAtTo(nextFilters.updatedAtTo || "");
    setTimeFilter("all");
  };

  return (
    <>
      {shouldShowInitialSkeleton ? (
        <ProjectSkeleton />
      ) : (
        <div className="flex h-full max-h-full min-h-0 flex-col gap-1 overflow-hidden text-neutral-900 dark:text-neutral-100 outline-none">
          <CommonFilterPanel
            open={showFilterPanel}
            onClose={() => setShowFilterPanel(false)}
            filterFields={projectFilterFields}
            filters={projectFilterValues}
            onFiltersChange={handleProjectPanelFiltersChange}
            onApplyFilters={() => {
              setPage(1);
              setShowFilterPanel(false);
            }}
            onClearFilters={handleResetDrawerFilters}
            title="Project Filters"
            entityKey="Project"
          />

          {/* TOOLBAR */}
          <div className="w-full rounded-xl py-1">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:flex-nowrap xl:justify-between">
              <div className="flex min-w-0 flex-1 flex-row flex-wrap items-stretch gap-2 md:flex-nowrap md:items-center">
                <div className="w-full flex-[0_1_240px] sm:flex-1 xl:max-w-[280px]">
                  <Input
                    type="text"
                    placeholder="Search projects or epc..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    startIcon={<Search className="h-4 w-4" />}
                    className="h-10 rounded-xl"
                  />
                </div>

                <div className="flex w-full md:w-auto rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden">
                  {[
                    { key: "all", label: "All" },
                    { key: "month", label: "Month" },
                    { key: "week", label: "Week" },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        handleQuickTimeFilterChange(
                          item.key as "all" | "month" | "week",
                        )
                      }
                      className={`flex-1 sm:flex-none px-4 py-2 text-[13px] transition-all
              ${
                timeFilter === item.key
                  ? "bg-brand-600 text-neutral-100"
                  : "bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800"
              }`}
                    >
                      {item.label}
                    </button>
                  ))}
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
                    {canCreateProject && (
                      <Button
                        variant="secondary"
                        onClick={() => setShowImportPanel(true)}
                        className="h-10 justify-center rounded-lg px-3 text-[13px]"
                      >
                        <ArrowDownToLine className="h-4 w-4" />
                        Import
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-start gap-2">
                    <ModuleViewToggle
                      options={viewTabs}
                      value={view}
                      onChange={(key) => setView(key as "list" | "card" | "board")}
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

                            {canCreateProject ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowImportPanel(true);
                                  setShowMobileMenu(false);
                                }}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                              >
                                <span className="text-base">
                                  <ArrowDownToLine className="h-4 w-4" />
                                </span>
                                <span>Import</span>
                              </button>
                            ) : null}

                            {canCreateProject ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedProjectId(null);
                                  setCreateFormKey((prev) => prev + 1);
                                  setOpenPanel(true);
                                  setShowMobileMenu(false);
                                }}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                              >
                                <span className="text-base">
                                  <Plus className="h-4 w-4" />
                                </span>
                                <span>New Project</span>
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
                    onChange={(key) => setView(key as "list" | "card" | "board")}
                  />
                ) : null}
                {canCreateProject && isDesktop && (
                  <Button
                    variant="primary"
                    onClick={() => {
                      setSelectedProjectId(null);
                      setCreateFormKey((prev) => prev + 1);
                      setOpenPanel(true);
                    }}
                    className="btn-primary h-10 w-full justify-center rounded-lg px-3 text-[13px] text-white sm:w-auto"
                  >
                    <Plus className="h-4 w-4" />
                    New Project
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* TABLE */}
          <div className={`flex min-h-0 flex-1 flex-col overflow-hidden p-1 ${gridTheme}`}>
            {view === "list" && (
              <div className={`flex min-h-0 flex-1 flex-col overflow-hidden ${gridTheme}`}>
                <CommonTable
                  key={`${page}-${pageSize}`}
                  className="project-list-no-checkbox inventory-table-surface"
                  entityKey={entityKey}
                  columns={columns}
                  defaultColumns={getProjectColumns(handleEdit, canEditProject, handleDelete, canDeleteProject, canViewProjectDetails, pinActionsColumn)}
                  pinSelectionColumn={isDesktop}
                  data={projectData}
                  loading={isLoading}
                  gridOptions={gridOptions}
                  refColumnPanel={columnPanelRef}
                  onColumnsChange={handleColumnsChange}
                  onResetColumns={resetColumns}
                  getRowId={(params: { data: ProjectType }) => params.data.id}
                  page={page}
                  pageSize={pageSize}
                  total={total}
                  totalPages={totalPages}
                  onPageChange={(newPage: number, newPageSize?: number) => {
                    setPage(newPage);
                    if (newPageSize) setPageSize(newPageSize);
                  }}
                />
              </div>
            )}

            {view === "card" && (
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <CommonCardList
                data={projectData}
                columns={columns.filter((c) => c.visible)}
                loading={false}
                getRowId={(row: ProjectType) => row.id}
                entityLabel="Project"
                entityKey={canViewProjectDetails ? "projects" : undefined}
                page={page}
                pageSize={pageSize}
                total={total}
                totalPages={totalPages}
                onPageChange={(newPage: number, newPageSize?: number) => {
                  setPage(newPage);
                  if (newPageSize) setPageSize(newPageSize);
                }}
              />
              </div>
            )}

            {view === "board" && (
              <ProjectBoardView
                search={debouncedSearch}
                stageId={stageFilter?.value || undefined}
                priority={priorityFilter || undefined}
                companyId={companyFilter?.value || undefined}
                createdBy={createdByFilter?.value || undefined}
                updatedBy={updatedByFilter?.value || undefined}
                createdPeriod={createdPeriod}
                createdAtFrom={createdAtFrom || undefined}
                createdAtTo={createdAtTo || undefined}
                updatedAtFrom={updatedAtFrom || undefined}
                updatedAtTo={updatedAtTo || undefined}
                assignedToIds={assignedUsersFilter.map((option) => option.value)}
                canEdit={canEditProject}
              />
            )}
          </div>
        </div>
      )}

      {/* Side Panel – create or edit */}
      <SidePanel
        open={openPanel}
        title={selectedProjectId ? "Edit Project" : "Create Project"}
        onClose={handleClosePanel}
      >
        {selectedProjectId ? (
          <EditProjectForm
            projectId={selectedProjectId}
            onSuccess={handleClosePanel}
            key={selectedProjectId}
          />
        ) : (
          <ProjectForm key={`create-${createFormKey}`} onSuccess={handleClosePanel} onCancel={handleClosePanel} />
        )}
      </SidePanel>

      <ProjectImportPanel
        open={showImportPanel}
        onClose={() => setShowImportPanel(false)}
      />

      <ConfirmationDialog
        open={deleteDialogOpen}
        onClose={() => { setDeleteDialogOpen(false); setProjectToDelete(null); }}
        onConfirm={handleConfirmDelete}
        title="Delete Project"
        message={`Are you sure you want to delete "${projectToDelete?.name || "this project"}"? This action cannot be undone.`}
        confirmText="Delete"
        type="danger"
        isLoading={isDeletingProject}
      />
    </>
  );
};

export default Project;
