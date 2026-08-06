import { useEffect, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import {
  Calendar,
  Flag,
  Receipt,
  LifeBuoy,
  ListChecks,
  FolderOpen,
  ChartGantt,
  ShoppingCart,
  Boxes,
  ClipboardList,
  Award,
  SolarPanel,
  MapPin,
  Copy,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Component,
  FolderPen,
  BatteryLow,
  UtilityPole,
  Building2
} from "lucide-react";

import Avatar from "@/components/common/Avatar";
import Button from "@/components/common/Button";
import Skeleton from "@/components/common/Skeleton";
import appToast from "@/components/common/toast";
import ProjectGanttChart from "./ProjectGanttChart";
import ProjectStageTimeline from "./ProjectStageTimeline";
import { useGetProjectByIdQuery } from "@/services/operations/project/api";
import EditStageForm from "../../components/form/project/EditStageForm";
import SidePanel from "../../components/common/SidePanel";
import AssignUserForm from "../../components/form/project/AssignUserForm";
import { useSelector } from "react-redux";
import OrderTab from "./Order/Order";
import ProjectInventory from "./ProjectInventory";
import CreateActivityForm from "../../components/form/project/CreateActivityForm";
import AddStageTimelineForm from "../../components/form/project/AddStageTimelineForm";
import ProjectActivities from "./ProjectActivities";
import DeleteActivityForm from "../../components/form/project/DeleteActivityForm";
import ProjectFilesTab from "./ProjectFilesTab";
import ProjectInvoiceTab from "./ProjectInvoiceTab";
import ProjectTicketTab from "./ProjectTicketTab";
import ProjectTaskTab from "./ProjectTaskTab";
import ProjectOverviewTab from "./ProjectOverviewTab";
import ProjectCertificatesTab from "./ProjectCertificatesTab";
import ProjectTestingTab from "./ProjectTestingTab";
import ActivityTemplatePickerPanel from "./ActivityTemplatePickerPanel";
import type { StageDefaultActivityTemplate } from "@/services/operations/stageAPI";

interface AssignedUser {
  id: string;
  full_name: string;
  avatar_url?: string | null;
  designation?: string;
}

interface ProjectContact {
  id: string;
  name?: string;
  designation?: string;
  emails?: string[];
  phone_numbers?: string[];
}

interface Project {
  id: string;
  name: string;
  description?: string;
  company_id?: string;
  company_name?: string;
  state?: string;
  city?: string;
  ac_capacity?: string;
  dc_capacity?: string;
  epc?: string;
  stage?: string;
  stage_name?: string;
  commissioning_date?: string;
  assigned_to?: AssignedUser[];
  contacts?: ProjectContact[];
  priority?: string;
  created_by?: string;
  created_by_name?: string;
  updated_by?: string;
  updated_by_name?: string;
  created_at?: string;
  updated_at?: string;
  files?: string[];
  certificate?: string[];
  project_type_name: string,
  project_subtype_name: string,
  stages?: { id: string; name: string; order_number?: number }[]
}

type ActivityTemplateDraft = Pick<
  StageDefaultActivityTemplate,
  "name" | "description"
>;

type ProjectAuthState = {
  auth?: {
    user?: {
      role?: string;
    };
    permissions?: string[];
  };
};

const PROJECT_DETAIL_VIEW_STORAGE_KEY = "project-detail-view-preference";
const PROJECT_STAGE_COLUMN_STORAGE_KEY = "project-detail-stage-column-open";
const PROJECT_INFO_COLUMN_STORAGE_KEY = "project-detail-info-column-open";

const isProjectDetailView = (
  value: string | null,
): value is
  | "overview"
  | "activity"
  | "files"
  | "stage"
  | "order"
  | "inventory"
  | "invoice"
  | "ticket"
  | "task"
  | "certificates"
  | "testing" =>
  value === "overview" ||
  value === "activity" ||
  value === "files" ||
  value === "stage" ||
  value === "order" ||
  value === "inventory" ||
  value === "invoice" ||
  value === "ticket" ||
  value === "task" ||
  value === "certificates" ||
  value === "testing";

const ProjectDetailSkeleton = () => (
  <div className="min-h-screen flex flex-col p-6 gap-6">
    <div className="flex justify-center">
      <div className="flex gap-3">
        <Skeleton className="h-10 w-28 rounded-full" />
        <Skeleton className="h-10 w-28 rounded-full" />
        <Skeleton className="h-10 w-28 rounded-full" />
      </div>
    </div>

    <div className="grid grid-cols-12 gap-6 flex-1">
      <div className="col-span-12 lg:col-span-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
        <Skeleton className="h-6 w-28 mb-5" />
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-12 lg:col-span-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
        <Skeleton className="h-6 w-36 mb-5" />
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4"
            >
              <div className="flex items-start gap-3">
                <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-5/6" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-12 lg:col-span-3 flex flex-col gap-6">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
          <div className="flex items-center justify-between mb-5">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-8 w-8 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-28" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
          <Skeleton className="h-5 w-28 mb-3" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-11/12" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
          <Skeleton className="h-5 w-32 mb-4" />
          <div className="flex items-center">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton
                key={index}
                className={`h-9 w-9 rounded-full border-2 border-white ${index === 0 ? "" : "-ml-2"}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

const ProjectDetail = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams] = useSearchParams();
  const resolvedProjectId = projectId ?? "";
  const requestedView = searchParams.get("tab");

  const [view, setView] = useState<
    | "overview"
    | "activity"
    | "files"
    | "stage"
    | "order"
    | "inventory"
    | "invoice"
    | "ticket"
    | "task"
    | "certificates"
    | "testing"
  >(() => {
    if (isProjectDetailView(requestedView)) {
      return requestedView;
    }

    if (typeof window === "undefined") {
      return "overview";
    }

    const storedView = window.localStorage.getItem(
      PROJECT_DETAIL_VIEW_STORAGE_KEY,
    );
    return isProjectDetailView(storedView) ? storedView : "overview";
  });

  const [isStageColumnOpen, setIsStageColumnOpen] = useState(() => {
    if (typeof window === "undefined") {
      return true;
    }

    const storedValue = window.localStorage.getItem(
      PROJECT_STAGE_COLUMN_STORAGE_KEY,
    );
    return storedValue === null ? true : storedValue === "true";
  });
  const [isMobileDropdownOpen, setIsMobileDropdownOpen] = useState(false);
  const [isInfoColumnOpen, setIsInfoColumnOpen] = useState(() => {
    if (typeof window === "undefined") {
      return true;
    }

    const storedValue = window.localStorage.getItem(
      PROJECT_INFO_COLUMN_STORAGE_KEY,
    );
    return storedValue === null ? true : storedValue === "true";
  });

  // for permission ----------------------

  const user = useSelector((state: ProjectAuthState) => state.auth);
  const permissions = user?.permissions || [];
  const role = user?.user?.role;

  const hasPermission = (perm: string) => {
    return (
      role === "super_admin" ||
      permissions.includes("*") ||
      permissions.includes(perm)
    );
  };

  const canAssignUsers = hasPermission("project:assign");
  const canEditStage = hasPermission("project:change-stage");
  const canCreateActivity = hasPermission("activity:create");
  const canEditActivity =
    hasPermission("activity:update:all") ||
    hasPermission("activity:update:own");
  const canAddStageTimeline = hasPermission("project:update-stage-plans");
  const canDeleteActivity =
    hasPermission("activity:delete:all") ||
    hasPermission("activity:delete:own") ||
    hasPermission("activity:manage");

  const [showAllMembers, setShowAllMembers] = useState(false);
  const [createActivityFormKey, setCreateActivityFormKey] = useState(0);
  const [activityTemplateDraft, setActivityTemplateDraft] =
    useState<ActivityTemplateDraft | null>(null);
  const [drawerType, setDrawerType] = useState<
    | "assign"
    | "stage"
    | "unassign"
    | "create activity"
    | "activity templates"
    | "Add time for stage"
    | "delete activity"
    | null
  >(null);
  const allViewTabs = [
    {
      key: "overview",
      label: "Overview",
      icon: <SolarPanel className="w-4 h-4" />,
      permissions: [] as string[],
    },
    {
      key: "activity",
      label: "Activity",
      icon: <ListChecks className="w-4 h-4" />,
      permissions: ["activity:read:all", "activity:read:own", "activity:manage"],
    },
    {
      key: "files",
      label: "Files",
      icon: <FolderOpen className="w-4 h-4" />,
      permissions: ["documents:read"],
    },
    {
      key: "invoice",
      label: "Invoice",
      icon: <Receipt className="w-4 h-4" />,
      permissions: ["invoice:read", "invoice:read:assigned"],
    },
    {
      key: "ticket",
      label: "Ticket",
      icon: <LifeBuoy className="w-4 h-4" />,
      permissions: ["ticket:read:all", "ticket:read:assigned"],
    },
    {
      key: "task",
      label: "Task",
      icon: <ClipboardList className="w-4 h-4" />,
      permissions: ["task:read:all", "task:read:assigned"],
    },
    {
      key: "stage",
      label: "Chart",
      icon: <ChartGantt className="w-4 h-4" />,
      permissions: ["stage:read"],
    },
    {
      key: "order",
      label: "Order",
      icon: <ShoppingCart className="w-4 h-4" />,
      permissions: ["order:read"],
    },
    {
      key: "inventory",
      label: "Inventory",
      icon: <Boxes className="w-4 h-4" />,
      permissions: ["inventory:read"],
    },
    {
      key: "certificates",
      label: "Certificates",
      icon: <Award className="w-4 h-4" />,
      permissions: [] as string[],
    },
    {
      key: "testing",
      label: "Testing",
      icon: <Component className="w-4 h-4" />,
      permissions: ["testing:read", "testing:manage"],
    },
  ];

  const viewTabs = allViewTabs.filter(
    (tab) => tab.permissions.length === 0 || tab.permissions.some((p) => hasPermission(p)),
  );

  const { data, isLoading, isError } =
    useGetProjectByIdQuery(resolvedProjectId);

  const project: Project | undefined = data?.data;
  const activeView = viewTabs.some((tab) => tab.key === view)
    ? view
    : "overview";
  const activeViewTab = viewTabs.find((tab) => tab.key === activeView);

  useEffect(() => {
    window.localStorage.setItem(PROJECT_DETAIL_VIEW_STORAGE_KEY, activeView);
  }, [activeView]);

  useEffect(() => {
    window.localStorage.setItem(
      PROJECT_STAGE_COLUMN_STORAGE_KEY,
      String(isStageColumnOpen),
    );
  }, [isStageColumnOpen]);

  useEffect(() => {
    window.localStorage.setItem(
      PROJECT_INFO_COLUMN_STORAGE_KEY,
      String(isInfoColumnOpen),
    );
  }, [isInfoColumnOpen]);

  const maxVisible = 5;
  const headerActions = [
    canAssignUsers && {
      key: "assign",
      label: "Accessible User",
      variant: "outline" as const,
      onClick: () => setDrawerType("assign"),
    },
    canEditStage && {
      key: "edit-stage",
      label: "Edit Stage",
      variant: "outline" as const,
      onClick: () => setDrawerType("stage"),
    },
    canAddStageTimeline && {
      key: "stage-timeline",
      label: "Add Stage Timeline",
      variant: "outline" as const,
      onClick: () => setDrawerType("Add time for stage"),
    },
    // canUnassignUsers && {
    //   key: "unassign",
    //   label: "Unassign User",
    //   variant: "outline" as const,
    //   onClick: () => setDrawerType("unassign"),
    // },
  ].filter(Boolean) as Array<{
    key: string;
    label: string;
    variant: "primary" | "outline" | "danger";
    onClick: () => void;
  }>;

  const formatIndianDate = (value?: string) => {
    if (!value) return "-";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";

    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  };

  const formatIndianDateTime = (value?: string) => {
    if (!value) return "-";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";

    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const handleCopyValue = async (value: string, label: "number" | "email") => {
    try {
      await navigator.clipboard.writeText(value);
      appToast.success(`${label === "number" ? "Number" : "Email"} copied`);
    } catch {
      appToast.error(`Failed to copy ${label}`);
    }
  };


  const getPriorityTagClassName = (priority?: string) => {
    switch (priority) {
      case "high":
        return "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20";
      case "medium":
        return "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20";
      case "low":
        return "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20";
      default:
        return "bg-neutral-100 text-neutral-700 ring-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700";
    }
  };

  if (role === "client") return <Navigate to="/projects" replace />;
  if (!resolvedProjectId) return <>No Project found</>;
  if (isLoading) return <ProjectDetailSkeleton />;
  if (isError) return <>Failed to load Project</>;
  if (!project) return <>No Project found</>;

  const closeDrawer = () => {
    setDrawerType(null);
    setActivityTemplateDraft(null);
  };

  const desktopGridClassName =
    isStageColumnOpen && isInfoColumnOpen
      ? "xl:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.8fr)_minmax(280px,0.9fr)]"
      : isStageColumnOpen
        ? "xl:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.8fr)]"
        : isInfoColumnOpen
          ? "xl:grid-cols-[minmax(0,1.8fr)_minmax(280px,0.9fr)]"
          : "xl:grid-cols-[minmax(0,1fr)]";

  const centerColumnClassName =
    isStageColumnOpen && isInfoColumnOpen
      ? "col-span-12 xl:col-start-2 xl:col-end-3"
      : isStageColumnOpen
        ? "col-span-12 xl:col-start-2 xl:col-end-3"
        : isInfoColumnOpen
          ? "col-span-12 xl:col-start-1 xl:col-end-2"
          : "col-span-12 xl:col-start-1 xl:col-end-2";
  const sidePanelClassName =
    "col-span-12 overflow-y-auto scrollbar-hide h-auto xl:h-[90vh]";
  const leftPanelClassName = `${sidePanelClassName} xl:col-start-1 xl:col-end-2`;
  const rightPanelClassName = isStageColumnOpen
    ? `${sidePanelClassName} xl:col-start-3 xl:col-end-4`
    : `${sidePanelClassName} xl:col-start-2 xl:col-end-3`;
  const iconToggleButtonClassName =
    "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-brand-600 shadow-sm transition hover:bg-brand-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-brand-400 dark:hover:bg-neutral-800";

  return (
    <div className="min-h-screen flex flex-col gap-3 rounded-md p-1 text-neutral-900 dark:text-neutral-900">
      <div className="flex flex-1 flex-col gap-3 xl:flex-row xl:justify-between justify-between items-center flex-wrap">
        <div className="flex w-full bg-white border border-neutral-200 flex-col items-center rounded-lg px-2 py-2 shadow-md dark:border-neutral-800 dark:bg-neutral-dark-100 md:flex-row md:flex-1 lg:flex-1 lg:flex-row">
          <div className="w-full md:hidden">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsStageColumnOpen((prev) => !prev)}
                className={`${iconToggleButtonClassName} shrink-0`}
                aria-label={
                  isStageColumnOpen
                    ? "Collapse project stages"
                    : "Expand project stages"
                }
              >
                {isStageColumnOpen ? (
                  <ChevronLeft className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
              <div className="relative min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setIsMobileDropdownOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none"
                >
                  <span className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center">
                      {activeViewTab?.icon}
                    </span>
                    {activeViewTab?.label}
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isMobileDropdownOpen ? "rotate-180" : ""}`} />
                </button>

                {isMobileDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-brand-100 bg-white shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
                    {viewTabs.map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => {
                          setView(tab.key as typeof view);
                          setIsMobileDropdownOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium transition ${
                          activeView === tab.key
                            ? "bg-brand-600 text-white"
                            : "text-neutral-700 hover:bg-brand-50 hover:text-brand-600 dark:text-neutral-200 dark:hover:bg-neutral-800"
                        }`}
                      >
                        <span className="flex h-4 w-4 items-center justify-center">{tab.icon}</span>
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="hidden md:flex md:flex-row md:items-center md:gap-1.5 md:overflow-x-auto md:scrollbar-hide">
            <button
              type="button"
              onClick={() => setIsStageColumnOpen((prev) => !prev)}
              className={`${iconToggleButtonClassName} shrink-0`}
              aria-label={
                isStageColumnOpen
                  ? "Collapse project stages"
                  : "Expand project stages"
              }
            >
              {isStageColumnOpen ? (
                <ChevronLeft className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
            {viewTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() =>
                  setView(
                    tab.key as
                      | "overview"
                      | "activity"
                      | "files"
                      | "stage"
                      | "order"
                      | "inventory"
                      | "invoice"
                      | "ticket"
                      | "task"
                      | "certificates"
                      | "testing",
                  )
                }
                aria-selected={activeView === tab.key}
                className={`shrink-0 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-dark-100 ${
                  activeView === tab.key
                    ? "bg-brand-600 text-white shadow-card-md"
                    : "text-neutral-700 hover:bg-brand-50 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                }`}
              >
                {tab.icon && (
                  <span className="flex h-4 w-4 items-center justify-center">
                    {tab.icon}
                  </span>
                )}
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex w-full flex-row items-center gap-2 overflow-x-auto rounded-xl px-0 py-1 scrollbar-hide sm:px-2 sm:py-2 lg:flex-1 lg:flex-wrap lg:items-end lg:justify-end lg:overflow-visible lg:gap-1">
          {headerActions.length > 0 &&
            headerActions.map((action) => (
              <Button
                key={action.key}
                variant={action.variant}
                size="sm"
                onClick={action.onClick}
                className="shrink-0 whitespace-nowrap text-[12px] px-4 py-3 sm:px-4 sm:py-3 lg:w-auto lg:p-[8px]"
              >
                <span>{action.label}</span>
              </Button>
            ))}
          <button
            type="button"
            onClick={() => setIsInfoColumnOpen((prev) => !prev)}
            className={`${iconToggleButtonClassName} shrink-0`}
            aria-label={
              isInfoColumnOpen
                ? "Collapse project details"
                : "Expand project details"
            }
          >
            {isInfoColumnOpen ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* MAIN GRID */}
      <div
        className={`grid grid-cols-12 gap-6 flex-1 scrollbar-hide ${desktopGridClassName}`}
      >
        {isStageColumnOpen ? (
          <div className={leftPanelClassName}>
            <ProjectStageTimeline projectId={resolvedProjectId} />
          </div>
        ) : null}
        {activeView === "overview" && (
          <div
            className={`${centerColumnClassName} overflow-y-auto min-h-64 scrollbar-hide h-auto lg:h-[90vh]`}
          >
            <ProjectOverviewTab
              projectId={resolvedProjectId}
              onTabChange={setView}
              hasPermission={hasPermission}
            />
          </div>
        )}
        {/* ACTIVITY */}
        {activeView === "activity" && (
          <div
            className={`${centerColumnClassName} overflow-y-auto min-h-64 scrollbar-hide h-auto lg:h-[90vh]`}
          >
            <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl p-4">
              <ProjectActivities
                projectId={resolvedProjectId}
                canCreateActivity={canCreateActivity}
                canEditActivity={canEditActivity}
                canDeleteActivity={canDeleteActivity}
                onCreateActivity={() => {
                  setActivityTemplateDraft(null);
                  setCreateActivityFormKey((prev) => prev + 1);
                  setDrawerType("create activity");
                }}
                onCreateFromTemplate={() => setDrawerType("activity templates")}
                onDeleteActivity={() => setDrawerType("delete activity")}
              />
            </div>
          </div>
        )}

        {/* ORDER */}
        {activeView === "order" && (
          <div className={`${centerColumnClassName} overflow-y-auto min-h-64 scrollbar-hide h-auto lg:h-[90vh]`}>
            <OrderTab
              projectId={project.id}
              companyId={project.company_id ?? ""}
            />
          </div>
        )}

        {/* stage */}
        {activeView === "stage" && (
          <div className={`${centerColumnClassName} overflow-y-auto min-h-64 scrollbar-hide h-auto lg:h-[90vh]`}>
            <div className="w-full rounded-2xl border border-neutral-200 dark:border-neutral-200 bg-white dark:bg-neutral-900 p-6 shadow-sm transition hover:shadow-md">
              <h2 className="font-semibold dark:text-neutral-900">
                Project GanttChart
              </h2>
              <ProjectGanttChart projectId={resolvedProjectId} />
            </div>
          </div>
        )}

        {/* FILES */}
        {activeView === "files" && (
          <div
            className={`${centerColumnClassName} overflow-y-auto min-h-64 scrollbar-hide h-auto lg:h-[90vh]`}
          >
            <ProjectFilesTab
              projectId={project.id}
              legacyFilePaths={project.files}
              className={centerColumnClassName}
            />
          </div>
        )}

        {/* INVOICE */}
        {activeView === "invoice" && (
          <div
            className={`${centerColumnClassName} overflow-y-auto min-h-64 scrollbar-hide h-auto lg:h-[90vh]`}
          >
            <ProjectInvoiceTab
              projectId={project.id}
              projectName={project.name}
              className={centerColumnClassName}
            />
          </div>
        )}

        {/* TICKET */}
        {activeView === "ticket" && (
          <div
            className={`${centerColumnClassName} overflow-y-auto min-h-64 scrollbar-hide h-auto lg:h-[90vh]`}
          >
            <ProjectTicketTab
              projectId={project.id}
              projectName={project.name}
              className={centerColumnClassName}
            />
          </div>
        )}

        {/* TASK */}
        {activeView === "task" && (
          <div 
            className={`${centerColumnClassName} overflow-y-auto min-h-64 scrollbar-hide h-auto lg:h-[90vh]`}
          >
          <ProjectTaskTab
            projectId={project.id}
            projectName={project.name}
            className={centerColumnClassName}
          />
          </div>
        )}

        {/* INVENTORY */}
        {activeView === "inventory" && (
          <div
            className={`${centerColumnClassName} overflow-y-auto scrollbar-hide h-auto lg:h-[90vh]`}
          >
            <ProjectInventory projectId={project.id} projectName={project.name} />
          </div>
        )}

        {/* CERTIFICATES */}
        {activeView === "certificates" && (
          <div
            className={`${centerColumnClassName} overflow-y-auto min-h-64 scrollbar-hide h-auto lg:h-[90vh]`}
          >
            <ProjectCertificatesTab
              projectId={project.id}
              legacyCertificatePaths={project.certificate ?? []}
              className={centerColumnClassName}
            />
          </div>
        )}

        {/* TESTING */}
        {activeView === "testing" && (
          <div
            className={`${centerColumnClassName} overflow-y-auto min-h-64 scrollbar-hide h-auto lg:h-[90vh]`}
          >
            <ProjectTestingTab
              projectId={project.id}
              projectName={project.name}
              projectEpc={project.epc}
            />
          </div>
        )}

        {/* PROJECT DETAILS */}
        {isInfoColumnOpen ? (
          <div className={`${rightPanelClassName} flex flex-col gap-6 text-xs`}>
            {/* DETAILS CARD */}
            {(project.name ||
              project.company_id ||
              project.commissioning_date ||
              project.priority ||
              project.state ||
              project.city ||
              project.ac_capacity ||
              project.dc_capacity ||
              project.epc) && (
              <div className="border bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800 rounded-xl p-6 shadow-sm hover:shadow-md transition">
                <h2 className="font-semibold mb-4 text-neutral-800 dark:text-neutral-900 flex justify-between items-center relative">
                  <span className="text-sm font-semibold tracking-tigh dark:text-neutral-200">
                    Project Details
                  </span>
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 dark:text-neutral-200">
                  <div className="flex items-start gap-3">
                    <FolderPen size={18} className="shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm text-neutral-500">Project Name</p>
                      <p className="text-sm">{project.name || "-"}</p>
                    </div>
                  </div>

                  {project.company_id && project.company_name && (
                    <div className="flex items-start gap-3">
                      <Building2 size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-neutral-500">Company (Client)</p>
                        <Link
                          to={`/companies/${project.company_id}`}
                          className="hover:text-brand-600 hover:underline"
                        >
                          {project.company_name}
                        </Link>
                      </div>
                    </div>
                  )}

                  {project.commissioning_date && (
                    <div className="flex items-start gap-3">
                      <Calendar size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-neutral-500">
                          Commissioning Date
                        </p>
                        <p>{formatIndianDate(project.commissioning_date)}</p>
                      </div>
                    </div>
                  )}

                  {project.priority && (
                    <div className="flex items-start gap-3">
                      <Flag size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-neutral-500">Priority</p>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ${getPriorityTagClassName(project.priority)}`}
                        >
                          {project.priority}
                        </span>
                      </div>
                    </div>
                  )}

                  {project.state && (
                    <div className="flex items-start gap-3">
                      <MapPin size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-neutral-500">State</p>
                        <p>{project.state}</p>
                      </div>
                    </div>
                  )}

                  {project.city && (
                    <div className="flex items-start gap-3">
                      <MapPin size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-neutral-500">City</p>
                        <p>{project.city}</p>
                      </div>
                    </div>
                  )}

                  {project.ac_capacity && (
                    <div className="flex items-start gap-3">
                      <UtilityPole size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-neutral-500">AC Capacity</p>
                        <p>{project.ac_capacity}</p>
                      </div>
                    </div>
                  )}

                  {project.dc_capacity && (
                    <div className="flex items-start gap-3">
                      <BatteryLow size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-neutral-500">DC Capacity</p>
                        <p>{project.dc_capacity}</p>
                      </div>
                    </div>
                  )}

                  {project.epc && (
                    <div className="flex items-start gap-3">
                      <Building2 size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-neutral-500">EPC</p>
                        <p>{project.epc}</p>
                      </div>
                    </div>
                  )}

                  {project.project_type_name && (
                    <div className="flex items-start gap-3">
                      <SolarPanel size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-neutral-500">Type</p>
                        <p>{project.project_type_name}</p>
                      </div>
                    </div>
                  )}

                  {project.project_subtype_name && (
                    <div className="flex items-start gap-3">
                      <Component size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-neutral-500">Sub-Type</p>
                        <p>{project.project_subtype_name}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {project.stages && project.stages.length > 0 ? (
              <div className="bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 shadow-sm hover:shadow-md transition">
                <h3 className="font-semibold mb-3 text-neutral-700 dark:text-neutral-500 text-xs uppercase tracking-wider">
                  Active Stages
                </h3>
                <div className="flex flex-col gap-2">
                  {project.stages.map((stageItem) => (
                    <div key={stageItem.id} className="flex items-center justify-between rounded-xl p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-2 w-2 rounded-full bg-brand-500 shrink-0 animate-pulse" />
                        <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate capitalize">
                          {stageItem.name}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : project.stage_name ? (
              <div className="bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 shadow-sm hover:shadow-md transition">
                <h3 className="font-semibold mb-3 text-neutral-700 dark:text-neutral-500 text-xs uppercase tracking-wider">
                  Active Stages
                </h3>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between rounded-xl p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="h-2 w-2 rounded-full bg-brand-500 shrink-0 animate-pulse" />
                      <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate capitalize">
                        {project.stage_name}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}


            {project.contacts && project.contacts.length > 0 && (
              <div className="bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div className="flex items-center gap-2 mb-4">
                  {/* <div className="p-2 rounded-lg dark:bg-neutral-200">
                  <Users className="w-4 h-4 text-brand-600" />
                </div> */}

                  <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-500">
                    Contacts
                  </h3>
                </div>

                <div className="flex flex-col gap-2">
                  {project.contacts.map((contact) => {
                    const contactName =
                      (contact.name ?? "").trim() || "Unnamed Contact";
                    const emails = (contact.emails ?? []).filter(Boolean);
                    const phoneNumbers = (contact.phone_numbers ?? []).filter(
                      Boolean,
                    );

                    return (
                      <div
                        key={contact.id}
                        className="rounded-xl text-sm text-neutral-700 transition dark:text-neutral-300"
                      >
                        <div className="flex items-center gap-3">
                          <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                            {contactName
                              .split(" ")
                              .filter(Boolean)
                              .map((part) => part[0])
                              .join("")
                              .toUpperCase()
                              .slice(0, 2) || "NA"}
                          </div>

                          <div className="min-w-0 flex-1">
                            <Link
                              to={`/contacts/${contact.id}?contact_type=organization`}
                              className="font-medium hover:text-brand-600 hover:underline"
                            >
                              {contactName}
                            </Link>

                            {contact.designation ? (
                              <div className="text-xs text-neutral-500 dark:text-neutral-500">
                                {contact.designation}
                              </div>
                            ) : null}

                            {phoneNumbers.length > 0 ? (
                              <div className="mt-2.5">
                                {phoneNumbers.map((phone) => (
                                  <div
                                    key={`${contact.id}-phone-${phone}`}
                                    className="flex items-center justify-between rounded-lg"
                                  >
                                    <div className="flex min-w-0 items-center">
                                      {/* <Phone className="h-3.5 w-3.5 shrink-0 text-neutral-500" /> */}
                                      <span className="truncate text-xs text-neutral-700 dark:text-neutral-300">
                                        {phone}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleCopyValue(phone, "number")
                                      }
                                      className="inline-flex rounded-md text-neutral-500 transition hover:bg-brand-50 hover:text-brand-600"
                                      aria-label={`Copy number ${phone}`}
                                    >
                                      <Copy className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            ) : null}

                            {emails.length > 0 ? (
                              <div className="">
                                {emails.map((email) => (
                                  <div
                                    key={`${contact.id}-email-${email}`}
                                    className="flex items-center justify-between gap-3 rounded-lg"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      {/* <Mail className="h-3.5 w-3.5 shrink-0 text-neutral-500" /> */}
                                      <span className="truncate text-xs text-neutral-700 dark:text-neutral-300">
                                        {email}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleCopyValue(email, "email")
                                      }
                                      className="inline-flex rounded-md text-neutral-500 transition hover:bg-brand-50 hover:text-brand-600"
                                      aria-label={`Copy email ${email}`}
                                    >
                                      <Copy className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* DESCRIPTION */}
            {project.description && (
              <div className="bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 dark:text-neutral-900 shadow-sm hover:shadow-md transition">
                <h3 className="font-semibold mb-2 dark:text-neutral-200">
                  Description
                </h3>

                <p className="text-sm text-neutral-600 dark:text-neutral-600">
                  {project.description}
                </p>
              </div>
            )}

            {/* assigned_to */}
            {project.assigned_to && project.assigned_to.length > 0 && (
              <div className="bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                {/* Header */}
                <div className="flex items-center gap-2 mb-4">
                  {/* <div className="p-2 rounded-lg dark:bg-neutral-200">
                  <Users className="w-4 h-4 text-brand-600 dark:text-brand-600" />
                </div> */}

                  <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-500">
                    Project Members
                  </h3>
                </div>

                {/* Members */}
                <div className="flex flex-wrap items-center gap-y-2">
                  {(showAllMembers ? project.assigned_to : project.assigned_to?.slice(0, maxVisible))?.map((user, index) => (
                    <Link key={user.id} to={`/profile?userId=${user.id}`} className={index === 0 ? "" : "-ml-2"}>
                      <Avatar
                        label={user.full_name ?? ""}
                        src={user.avatar_url}
                        seed={user.id}
                        size={36}
                        className="ring-2 ring-white dark:ring-neutral-950"
                      />
                    </Link>
                  ))}

                  {/* +N toggle */}
                  {!showAllMembers && project.assigned_to.length > maxVisible && (
                    <button
                      type="button"
                      onClick={() => setShowAllMembers(true)}
                      className="w-9 h-9 -ml-2 rounded-full border-2 border-white bg-neutral-200 hover:bg-neutral-300 text-neutral-700 text-xs font-medium flex items-center justify-center transition"
                    >
                      +{project.assigned_to.length - maxVisible}
                    </button>
                  )}

                  {showAllMembers && project.assigned_to.length > maxVisible && (
                    <button
                      type="button"
                      onClick={() => setShowAllMembers(false)}
                      className="ml-2 text-xs text-neutral-500 hover:text-brand-600 transition"
                    >
                      Show less
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* META INFO */}
            {(project.created_by_name ||
              project.updated_by_name ||
              project.created_at ||
              project.updated_at) && (
              <div className="bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 dark:text-neutral-500 shadow-sm hover:shadow-md transition">
                <h3 className="font-semibold mb-3 dark:text-neutral-200">
                  Project Info
                </h3>

                <div className="text-sm flex flex-col gap-2">
                  {project.created_by_name && project.created_by && (
                    <div>
                      <span className="text-neutral-900 dark:text-neutral-200">
                        Created By:
                      </span>{" "}
                      <Link
                        to={`/profile?userId=${project.created_by}`}
                        className="hover:text-brand-600 hover:underline"
                      >
                        {project.created_by_name}
                      </Link>
                    </div>
                  )}

                  {project.updated_by_name && project.updated_by && (
                    <div>
                      <span className="text-neutral-900 dark:text-neutral-200">
                        Updated By:
                      </span>{" "}
                      <Link
                        to={`/profile?userId=${project.updated_by}`}
                        className="hover:text-brand-600 hover:underline"
                      >
                        {project.updated_by_name}
                      </Link>
                    </div>
                  )}

                  {project.created_at && (
                    <div>
                      <span className="text-neutral-900 dark:text-neutral-200">
                        Created At:
                      </span>{" "}
                      {formatIndianDateTime(project.created_at)}
                    </div>
                  )}

                  {project.updated_at && (
                    <div>
                      <span className="text-neutral-900 dark:text-neutral-200">
                        Updated At:
                      </span>{" "}
                      {formatIndianDateTime(project.updated_at)}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>

      <SidePanel
        open={drawerType !== null}
        title={
          drawerType === "assign"
            ? "Manage Users"
            : drawerType === "stage"
              ? "Edit Stage"
              : drawerType === "activity templates"
                ? "Activity Templates"
                : drawerType === "create activity"
                  ? "Create Activity"
                  : drawerType === "Add time for stage"
                    ? "Add Stage Timeline"
                    : drawerType === "delete activity"
                      ? "Delete Activity"
                      : "Manage Users"
        }
        onClose={closeDrawer}
      >
        {drawerType === "assign" && (
          <AssignUserForm
            projectId={project.id}
            assignedUsers={project.assigned_to || []}
            onClose={closeDrawer}
          />
        )}

        {drawerType === "stage" && (
          <EditStageForm projectId={resolvedProjectId} onSuccess={closeDrawer} />
        )}

        {drawerType === "create activity" && (
          <CreateActivityForm
            key={`create-activity-${createActivityFormKey}`}
            projectId={resolvedProjectId}
            assignedUsers={project.assigned_to || []}
            initialValues={
              activityTemplateDraft
                ? {
                    name: activityTemplateDraft.name,
                    description: activityTemplateDraft.description,
                  }
                : undefined
            }
            onSuccess={closeDrawer}
          />
        )}

        {drawerType === "activity templates" && (
          <ActivityTemplatePickerPanel
            onSelect={({ template }) => {
              setActivityTemplateDraft({
                name: template.name,
                description: template.description,
              });
              setCreateActivityFormKey((prev) => prev + 1);
              setDrawerType("create activity");
            }}
          />
        )}

        {drawerType === "Add time for stage" && (
          <AddStageTimelineForm projectId={resolvedProjectId} />
        )}

        {drawerType === "delete activity" && (
          <DeleteActivityForm
            projectId={resolvedProjectId}
            onSuccess={closeDrawer}
          />
        )}

        {drawerType === "unassign" && (
          <AssignUserForm
            projectId={project.id}
            assignedUsers={project.assigned_to || []}
            onClose={closeDrawer}
          />
        )}
      </SidePanel>
    </div>
  );
};

export default ProjectDetail;
