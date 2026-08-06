import Button from "@/components/common/Button";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Input from "@/components/common/Input";
import ModuleViewToggle from "@/components/common/ModuleViewToggle";
import PillTabs, { type PillTab } from "@/components/common/PillTabs";
import Skeleton from "@/components/common/Skeleton";
import type { Task, TaskStatus } from "@/store/taskSlice";
import { useNavigate } from "react-router-dom";
import {
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Columns2,
  Columns3,
  GripVertical,
  History,
  List,
  MoreVertical,
  Pause,
  PencilLine,
  Play,
  Plus,
  Trash2,
  Search,
  FilterIcon,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  formatTaskDuration,
  formatTaskPriority,
  formatTaskStatus,
  getTaskDescriptionPreview,
  formatReadableDate,
  formatReadableDateTime,
  getInitials,
  canTaskMoveToStatus,
  taskBoardCardSurfaceStyles,
  taskPriorityBadgeStyles,
  taskProjectBadgeStyles,
  taskStatusBadgeStyles,
} from "./taskUiShared";

function TaskAssigneeChip({
  assignedTo,
  assignedToId,
  assigneeEmail,
  assigneeAvatarUrl,
  compact = false,
}: {
  assignedTo?: string;
  assignedToId?: string;
  assigneeEmail?: string;
  assigneeAvatarUrl?: string;
  compact?: boolean;
}) {
  const navigate = useNavigate();
  const hasLinkedUser = Boolean(assignedToId);
  const [imgFailed, setImgFailed] = useState(false);
  const showAvatar = Boolean(assigneeAvatarUrl && !imgFailed);

  return (
    <button
      type="button"
      disabled={!hasLinkedUser}
      className={`group flex min-w-0 items-center gap-2 text-left ${hasLinkedUser ? "cursor-pointer" : "cursor-default"}`}
      onClick={(event) => {
        event.stopPropagation();
        if (!assignedToId) return;
        navigate(`/profile?userId=${assignedToId}`);
      }}
      title={hasLinkedUser ? "Open assignee profile" : undefined}
    >
      <div className={`card flex items-center justify-center rounded-full p-0 text-xs font-bold overflow-hidden transition-transform ${compact ? "h-8 w-8" : "h-9 w-9"} ${hasLinkedUser ? "group-hover:scale-[1.03]" : ""}`}>
        {showAvatar ? (
          <img
            src={assigneeAvatarUrl}
            alt={assignedTo || ""}
            className="h-full w-full object-cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          getInitials(assignedTo)
        )}
      </div>
      <div className="min-w-0">
        <p className={`truncate font-medium text-brand-600 dark:text-brand-400 ${compact ? "text-[12px]" : "text-sm"}`}>
          {assignedTo || "Unassigned"}
        </p>
        {assigneeEmail ? (
          <p className="truncate text-[11px] text-neutral-500 dark:text-neutral-dark-700">{assigneeEmail}</p>
        ) : null}
      </div>
    </button>
  );
}

const taskActionButtonStyles: Record<TaskStatus, string> = {
  todo: "border-neutral-300 bg-neutral-50 text-neutral-800 hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-dark-300 dark:bg-neutral-dark-50 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-50",

  inprogress: "border-blue-300 bg-blue-50 text-blue-800 hover:border-blue-400 hover:bg-blue-50 dark:border-sky-600 dark:bg-blue-dark-200/10 dark:text-blue-300 dark:hover:bg-blue-dark-200/10",

  pause: "border-brand-300 bg-brand-50 text-brand-800 hover:border-brand-400 hover:bg-brand-50 dark:border-brand-900 dark:bg-brand-950/10 dark:text-brand-300 dark:hover:bg-brand-950/10",

  completed: "border-green-300 bg-green-50 text-green-800 hover:border-green-400 hover:bg-green-50 dark:border-green-dark-100 dark:bg-green-dark-100/10 dark:text-green-300 dark:hover:bg-green-dark-100/10",

  cancelled: "border-neutral-300 bg-neutral-100 text-neutral-800 hover:border-neutral-400 hover:bg-neutral-100 dark:border-neutral-dark-300 dark:bg-neutral-dark-100/10 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-100/10",
};

export function TaskListToolbar({
  search,
  onSearchChange,
  view,
  onViewChange,
  onOpenCreate,
  onOpenFilters,
  onOpenColumns,
  selectedTaskCount = 0,
  assigneeOptions = [],
  bulkAssignedTo = "",
  onBulkAssignedToChange,
  onApplyBulkAssign,
  bulkAssignLoading = false,
  onBulkDelete,
  bulkDeleteLoading = false,
  canAssign = false,
  canDelete = false,
  canCreate = true,
  statusTabs = [],
  selectedStatus = "all",
  onStatusChange,
  showMineOnlyToggle = false,
  mineOnly = false,
  onToggleMineOnly,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  view: "list" | "board";
  onViewChange: (value: "list" | "board") => void;
  onOpenCreate: () => void;
  onOpenFilters: () => void;
  onOpenColumns?: () => void;
  selectedTaskCount?: number;
  assigneeOptions?: Option[];
  bulkAssignedTo?: string;
  onBulkAssignedToChange?: (value: string) => void;
  onApplyBulkAssign?: () => void;
  bulkAssignLoading?: boolean;
  onBulkDelete?: () => void;
  bulkDeleteLoading?: boolean;
  canAssign?: boolean;
  canDelete?: boolean;
  canCreate?: boolean;
  statusTabs?: PillTab[];
  selectedStatus?: string;
  onStatusChange?: (value: string) => void;
  showMineOnlyToggle?: boolean;
  mineOnly?: boolean;
  onToggleMineOnly?: () => void;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // const searchRefDesktop = useRef<HTMLInputElement>(null);
  // const searchRefMobile = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const close = () => setMobileMenuOpen(false);
    if (!mobileMenuOpen) return;
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [mobileMenuOpen]);

  const loadAssigneeOptions = async (inputValue: string) => {
    const normalizedInput = inputValue.trim().toLowerCase();
    if (!normalizedInput) return assigneeOptions.slice(0, 10);

    return assigneeOptions
      .filter((option) => option.label.toLowerCase().includes(normalizedInput))
      .slice(0, 10);
  };
  const getSingleOptionValue = (option: Option | readonly Option[] | null) => {
    if (!option || Array.isArray(option)) return "";
    return (option as Option).value;
  };

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="hidden gap-3 py-0.5 md:flex md:flex-wrap md:items-center">
        <div className="min-w-0 w-full md:w-auto md:flex-1 md:max-w-md">
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search tasks..."
            startIcon={<Search className="h-4 w-4" />}
            className="h-10 rounded-xl"
          />
        </div>
        {statusTabs.length > 0 ? (
          <PillTabs
            tabs={statusTabs}
            selected={selectedStatus}
            onChange={onStatusChange ?? (() => {})}
            size="xs"
            className="w-full lg:w-auto lg:max-w-[620px]"
          />
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          {showMineOnlyToggle ? (
            <Button
              type="button"
              variant={mineOnly ? "primary" : "secondary"}
              className={`${mineOnly ? "btn-primary text-white" : ""} justify-center rounded-sm px-4 text-[13px]`}
              onClick={onToggleMineOnly}
            >
              <User className="h-4 w-4" />
              <span>{mineOnly ? "Showing My Tasks" : "Show My Tasks"}</span>
            </Button>
          ) : null}
          {canCreate ? (
            <Button
              type="button"
              variant="primary"
              onClick={onOpenCreate}
            >
              <Plus className="h-4 w-4" />
              <span className="hidden lg:inline">New Task</span>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={onOpenFilters}
          >
            <FilterIcon className="h-4 w-4" />
            <span className="hidden lg:inline">Filters</span>
          </Button>
          {view === "list" ? (
            <Button
              type="button"
              variant="outline"
              onClick={onOpenColumns}
            >
              <Columns2 className="h-4 w-4" />
              <span className="hidden lg:inline">Columns</span>
            </Button>
          ) : null}
          <div dir="ltr">
            <ModuleViewToggle
              options={[
                { key: "list", label: "", icon: <List className="h-4 w-4" /> },
                { key: "board", label: "", icon: <Columns3 className="h-4 w-4" /> },
              ]}
              value={view}
              onChange={onViewChange}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 py-0.5 md:hidden">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search tasks..."
              startIcon={<Search className="h-4 w-4" />}
              className="h-10 rounded-xl"
            />
          </div>
          <button
            type="button"
            className="card inline-flex h-10 w-10 items-center justify-center rounded-xl p-0"
            aria-haspopup="menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            title="More options"
          >
            <MoreVertical className="h-5 w-5 text-neutral-700 dark:text-neutral-dark-900" />
          </button>
        </div>
        {statusTabs.length > 0 ? (
          <PillTabs
            tabs={statusTabs}
            selected={selectedStatus}
            onChange={onStatusChange ?? (() => {})}
            size="xs"
            className="w-full"
          />
        ) : null}
        
        {mobileMenuOpen ? (
          <div className="relative" role="menu" aria-label="Task actions">
            <div className="absolute right-0 top-1 z-50 w-[min(92vw,260px)] rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
              <button
                type="button"
                role="menuitem"
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                  view === "list"
                    ? "bg-brand-600 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                }`}
                onClick={() => {
                  onViewChange("list");
                  setMobileMenuOpen(false);
                }}
              >
                <List className="h-4 w-4" />
                <span>List</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                  view === "board"
                    ? "bg-brand-600 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                }`}
                onClick={() => {
                  onViewChange("board");
                  setMobileMenuOpen(false);
                }}
              >
                <Columns3 className="h-4 w-4" />
                <span>Board</span>
              </button>

              <div className="my-2 border-t border-neutral-200 dark:border-neutral-dark-300" />

              {showMineOnlyToggle ? (
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  onClick={() => {
                    onToggleMineOnly?.();
                    setMobileMenuOpen(false);
                  }}
                >
                  <User className="h-4 w-4" />
                  <span>{mineOnly ? "Showing My Tasks" : "Show My Tasks"}</span>
                </button>
              ) : null}

              {canCreate ? (
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  onClick={() => {
                    onOpenCreate();
                    setMobileMenuOpen(false);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>New Task</span>
                </button>
              ) : null}

              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                onClick={() => {
                  onOpenFilters();
                  setMobileMenuOpen(false);
                }}
              >
                <FilterIcon className="h-4 w-4" />
                <span>Filters</span>
              </button>
              {view === "list" && onOpenColumns ? (
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  onClick={() => {
                    onOpenColumns();
                    setMobileMenuOpen(false);
                  }}
                >
                  <Columns2 className="h-4 w-4" />
                  <span>Columns</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        
      </div>

   

      {(canAssign || canDelete) && selectedTaskCount > 0 ? (
        <div className="flex min-w-0 flex-1 flex-wrap items-stretch gap-2">
          <div className="flex h-10 w-full items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-[13px] font-semibold text-neutral-700 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-900 sm:w-auto sm:justify-start">
            {selectedTaskCount} selected
          </div>
          {canAssign ? (
            <>
              <div className="w-full min-w-0 flex-1 sm:min-w-[220px] xl:max-w-[260px]">
                <AsyncSelect
                  loadOptions={loadAssigneeOptions}
                  value={assigneeOptions.find((option) => option.value === bulkAssignedTo) ?? null}
                  onChange={(option) => onBulkAssignedToChange?.(getSingleOptionValue(option))}
                  placeholder="Bulk assign"
                  isClearable
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                className="h-10 w-full justify-center rounded-lg px-4 text-[13px] sm:w-auto"
                disabled={!bulkAssignedTo || bulkAssignLoading}
                loading={bulkAssignLoading}
                onClick={onApplyBulkAssign}
              >
                Assign Selected
              </Button>
            </>
          ) : null}
          {canDelete ? (
            <Button
              type="button"
              variant="danger"
              className="h-10 w-full justify-center rounded-lg px-4 text-[13px] sm:w-auto"
              loading={bulkDeleteLoading}
              onClick={onBulkDelete}
            >
              Delete Selected
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function TaskBoardToolbar({
  search,
  onSearchChange,
  view,
  onViewChange,
  onOpenCreate,
  onOpenFilters,
  canCreate = true,
  showMineOnlyToggle = false,
  mineOnly = false,
  onToggleMineOnly,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  view: "list" | "board";
  onViewChange: (value: "list" | "board") => void;
  onOpenCreate: () => void;
  onOpenFilters: () => void;
  canCreate?: boolean;
  showMineOnlyToggle?: boolean;
  mineOnly?: boolean;
  onToggleMineOnly?: () => void;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const close = () => setMobileMenuOpen(false);
    if (!mobileMenuOpen) return;
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [mobileMenuOpen]);

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="hidden gap-3 py-0.5 md:flex md:items-center md:justify-between">
        <div className="min-w-0 flex-1 max-w-md">
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search tasks..."
            startIcon={<Search className="h-4 w-4" />}
            className="h-10 rounded-xl"
          />
        </div>
        <div className="flex items-center gap-2">
          {showMineOnlyToggle ? (
            <Button
              type="button"
              variant={mineOnly ? "primary" : "secondary"}
              className={`${mineOnly ? "btn-primary text-white" : ""} justify-center rounded-sm px-4 text-[13px]`}
              onClick={onToggleMineOnly}
            >
              <User className="h-4 w-4" />
              <span>{mineOnly ? "Showing My Tasks" : "Show My Tasks"}</span>
            </Button>
          ) : null}
          {canCreate ? (
            <Button
              type="button"
              variant="primary"
              onClick={onOpenCreate}
            >
              <Plus className="h-4 w-4" />
              <span className="hidden lg:inline">New Task</span>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={onOpenFilters}
          >
            <FilterIcon className="h-4 w-4" />
            <span className="hidden lg:inline">Filters</span>
          </Button>
          <div dir="ltr">
            <ModuleViewToggle
              options={[
                { key: "list", label: "", icon: <List className="h-4 w-4" /> },
                { key: "board", label: "", icon: <Columns3 className="h-4 w-4" /> },
              ]}
              value={view}
              onChange={onViewChange}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 py-0.5 md:hidden">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search tasks..."
              startIcon={<Search className="h-4 w-4" />}
              className="h-10 rounded-xl"
            />
          </div>
          <button
            type="button"
            className="card inline-flex h-10 w-10 items-center justify-center rounded-xl p-0"
            aria-haspopup="menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            title="More options"
          >
            <MoreVertical className="h-5 w-5 text-neutral-700 dark:text-neutral-dark-900" />
          </button>
        </div>
        {mobileMenuOpen ? (
          <div className="relative" role="menu" aria-label="Task actions">
            <div className="absolute right-0 top-1 z-50 w-[min(92vw,260px)] rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
              <button
                type="button"
                role="menuitem"
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                  view === "list"
                    ? "bg-brand-600 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                }`}
                onClick={() => {
                  onViewChange("list");
                  setMobileMenuOpen(false);
                }}
              >
                <List className="h-4 w-4" />
                <span>List</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                  view === "board"
                    ? "bg-brand-600 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                }`}
                onClick={() => {
                  onViewChange("board");
                  setMobileMenuOpen(false);
                }}
              >
                <Columns3 className="h-4 w-4" />
                <span>Board</span>
              </button>

              <div className="my-2 border-t border-neutral-200 dark:border-neutral-dark-300" />

              {showMineOnlyToggle ? (
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  onClick={() => {
                    onToggleMineOnly?.();
                    setMobileMenuOpen(false);
                  }}
                >
                  <User className="h-4 w-4" />
                  <span>{mineOnly ? "Showing My Tasks" : "Show My Tasks"}</span>
                </button>
              ) : null}

              {canCreate ? (
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  onClick={() => {
                    onOpenCreate();
                    setMobileMenuOpen(false);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>New Task</span>
                </button>
              ) : null}

              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                onClick={() => {
                  onOpenFilters();
                  setMobileMenuOpen(false);
                }}
              >
                <FilterIcon className="h-4 w-4" />
                <span>Filters</span>
              </button>

          
            </div>
          </div>
        ) : null}
      </div>

     
    </div>
  );
}

export function TaskListPageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <div className="grid gap-2 xl:grid-cols-[auto_minmax(0,1fr)] xl:items-center">
          <div className="card flex w-full flex-wrap gap-2 rounded-xl p-3 xl:w-auto xl:max-w-[620px]">
            <Skeleton className="h-10 w-14 rounded-full" />
            <Skeleton className="h-10 w-20 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="h-10 w-24 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-full" />
          </div>
          <div className="grid w-full gap-2 sm:grid-cols-2 xl:w-auto xl:grid-cols-[minmax(190px,220px)_auto_auto_auto] xl:items-center">
            <Skeleton className="h-11 rounded-xl" />
            <Skeleton className="h-11 w-[108px] rounded-xl" />
            <div className="card inline-flex gap-1 rounded-xl p-1">
              <Skeleton className="h-9 w-24 rounded-lg" />
              <Skeleton className="h-9 w-20 rounded-lg" />
            </div>
            <Skeleton className="h-11 w-[124px] rounded-xl" />
          </div>
        </div>
        <TaskListSkeleton />
      </div>
    </div>
  );
}

export function TaskBoardPageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <div className="space-y-2 xl:-mt-1">
          <div className="card flex w-full flex-wrap gap-2 rounded-xl p-3 xl:w-auto xl:max-w-max">
            <Skeleton className="h-10 w-14 rounded-full" />
            <Skeleton className="h-10 w-20 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="h-10 w-24 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-full" />
          </div>
          <div className="grid w-full gap-2 sm:grid-cols-2 xl:w-auto xl:grid-cols-[auto_minmax(180px,210px)_150px_170px_auto_auto] xl:items-center">
            <Skeleton className="h-11 w-[108px] rounded-xl" />
            <Skeleton className="h-11 rounded-xl" />
            <Skeleton className="h-11 rounded-xl" />
            <Skeleton className="h-11 rounded-xl" />
            <div className="card inline-flex gap-1 rounded-xl p-1">
              <Skeleton className="h-9 w-24 rounded-lg" />
              <Skeleton className="h-9 w-20 rounded-lg" />
            </div>
            <Skeleton className="h-11 w-[124px] rounded-xl" />
          </div>
        </div>
        <TaskBoardSkeleton />
      </div>
    </div>
  );
}

export function TaskListSkeleton() {
  return (
    <div className="card min-h-[720px] overflow-hidden rounded-xl p-0 shadow-none">
      <div className="grid grid-cols-[50px_300px_150px_150px_190px_150px_160px_160px_140px] gap-4 border-b px-4 py-4">
        <Skeleton className="h-5 w-5 rounded-md" />
        <Skeleton className="h-4 w-20 rounded-full" />
        <Skeleton className="h-4 w-14 rounded-full" />
        <Skeleton className="h-4 w-14 rounded-full" />
        <Skeleton className="h-4 w-20 rounded-full" />
        <Skeleton className="h-4 w-16 rounded-full" />
        <Skeleton className="h-4 w-20 rounded-full" />
        <Skeleton className="h-4 w-14 rounded-full" />
        <Skeleton className="h-4 w-14 rounded-full" />
      </div>
      <div className="space-y-0">
        {Array.from({ length: 7 }).map((_, index) => (
          <div
            key={index}
            className="grid grid-cols-[50px_300px_150px_150px_190px_150px_160px_160px_140px] gap-4 border-b px-4 py-5 last:border-b-0"
          >
            <div className="flex items-center">
              <Skeleton className="h-5 w-5 rounded-md" />
            </div>
            <div className="space-y-2.5">
              <Skeleton className="h-5 w-40 rounded-full" />
              <Skeleton className="h-3.5 w-64 rounded-full" />
              <Skeleton className="h-3.5 w-52 rounded-full" />
            </div>
            <div className="flex items-center">
              <Skeleton className="h-7 w-24 rounded-full" />
            </div>
            <div className="flex items-center">
              <Skeleton className="h-7 w-24 rounded-full" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-9 w-9 rounded-full" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="flex items-center">
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="flex items-center">
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="flex items-center">
              <Skeleton className="h-7 w-24 rounded-full" />
            </div>
            <div className="flex items-center">
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TaskBoardSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-5">
      {Array.from({ length: 5 }).map((_, columnIndex) => (
        <section key={columnIndex} className="card overflow-hidden rounded-xl shadow-none">
          <header className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-8 rounded-xl" />
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-7 w-10 rounded-full" />
            </div>
          </header>
          <div className="min-h-[420px] space-y-3 p-3">
            {Array.from({ length: columnIndex === 2 || columnIndex === 4 ? 1 : 2 }).map((__, cardIndex) => (
              <div key={cardIndex} className="card rounded-xl border p-3.5 shadow-none">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <Skeleton className="mt-1 h-4 w-4 rounded-md" />
                    <div className="space-y-2.5">
                      <Skeleton className="h-5 w-28 rounded-full" />
                      <Skeleton className="h-5 w-24 rounded-full" />
                      <Skeleton className="h-3.5 w-20 rounded-full" />
                    </div>
                  </div>
                  <Skeleton className="h-7 w-20 rounded-full" />
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <Skeleton className="h-4 w-24 rounded-full" />
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <Skeleton className="h-4 w-24 rounded-full" />
                  <Skeleton className="h-4 w-12 rounded-full" />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20 rounded-full" />
                    <Skeleton className="h-4 w-24 rounded-full" />
                  </div>
                  <Skeleton className="h-9 w-9 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
          <footer className="border-t px-4 py-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-7 w-10 rounded-full" />
            </div>
          </footer>
        </section>
      ))}
    </div>
  );
}

export function TaskListView({ tasks }: { tasks: Task[] }) {
  return (
    <>
      <div className="hidden xl:block">
        <div className="overflow-hidden rounded-xl">
          <div className="grid grid-cols-[36px_2.5fr_1fr_1fr_1.4fr_1.2fr_1.2fr_1.2fr_1fr] gap-4 border-b px-6 py-5 text-sm font-medium opacity-70">
            <div><input type="checkbox" className="h-5 w-5 rounded border-neutral-300" /></div>
            <div>Task</div>
            <div>Status</div>
            <div>Priority</div>
            <div>Assigned To</div>
            <div>Due Date</div>
            <div>Estimated Time</div>
            <div>Project</div>
            <div>Updated</div>
          </div>
          {tasks.map((task) => (
            <div
              key={task.id}
              className="grid grid-cols-[36px_2.5fr_1fr_1fr_1.4fr_1.2fr_1.2fr_1.2fr_1fr] gap-4 border-b px-6 py-5 last:border-b-0"
            >
              <div className="pt-1">
                <input type="checkbox" className="h-5 w-5 rounded border-neutral-300" />
              </div>
              <div>
                <p className="text-[15px] font-semibold">{task.title}</p>
                <p className="mt-1 line-clamp-2 max-w-[320px] overflow-hidden text-sm leading-6 opacity-70">
                  {getTaskDescriptionPreview(task.description)}
                </p>
              </div>
              <div>
                <span className={taskStatusBadgeStyles[task.status]}>{formatTaskStatus(task.status)}</span>
              </div>
              <div>
                <span className={taskPriorityBadgeStyles[task.priority]}>{formatTaskPriority(task.priority)}</span>
              </div>
              <div className="flex items-center gap-2">
                <TaskAssigneeChip
                  assignedTo={task.assignedTo}
                  assignedToId={task.assignedToId}
                  assigneeEmail={task.assigneeEmail}
                  assigneeAvatarUrl={task.assigneeAvatarUrl}
                />
              </div>
              <div className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 opacity-70" />
                <span>{formatReadableDate(task.dueDate)}</span>
              </div>
              <div className="inline-flex items-center gap-2">
                <Clock3 className="h-4 w-4 opacity-70" />
                <span>{task.estimatedTime ? `${task.estimatedTime}h` : "-"}</span>
              </div>
              <div>
                <span className={taskProjectBadgeStyles[task.projectName || ""] || "badge"}>
                  {task.projectName || "-"}
                </span>
              </div>
              <div className="opacity-70">{formatReadableDateTime(task.updatedAt)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 xl:hidden">
        {tasks.map((task) => (
          <article key={task.id} className="card rounded-xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">{task.title}</h3>
                <p className="mt-1 line-clamp-2 overflow-hidden text-sm leading-6 opacity-70">
                  {getTaskDescriptionPreview(task.description)}
                </p>
              </div>
              <input type="checkbox" className="mt-1 h-5 w-5 rounded border-neutral-300" />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className={taskStatusBadgeStyles[task.status]}>{formatTaskStatus(task.status)}</span>
              <span className={taskPriorityBadgeStyles[task.priority]}>{formatTaskPriority(task.priority)}</span>
              <span className={taskProjectBadgeStyles[task.projectName || ""] || "badge"}>
                {task.projectName || "-"}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-2 text-sm">
                <TaskAssigneeChip
                  assignedTo={task.assignedTo}
                  assignedToId={task.assignedToId}
                  assigneeEmail={task.assigneeEmail}
                  assigneeAvatarUrl={task.assigneeAvatarUrl}
                />
              </div>
              <div className="inline-flex items-center gap-2 text-sm">
                <CalendarDays className="h-4 w-4 opacity-70" />
                <span>{formatReadableDate(task.dueDate)}</span>
              </div>
              <div className="inline-flex items-center gap-2 text-sm">
                <Clock3 className="h-4 w-4 opacity-70" />
                <span>{task.estimatedTime ? `${task.estimatedTime}h` : "-"}</span>
              </div>
              <div className="inline-flex items-center gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 opacity-70" />
                <span>{task.status === "completed" ? formatTaskDuration(task.completedIn) : "-"}</span>
              </div>
              <div className="text-sm opacity-70">{formatReadableDateTime(task.updatedAt)}</div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

export function TaskBoardCard({
  task,
  dragState,
  onOpenDetails,
  onEdit,
  onDelete,
  onStatusChange,
  canEdit = true,
  canDelete = true,
  canChangeStatus = true,
  canReopen = false,
}: {
  task: Task;
  dragState: {
    isDragging: boolean;
    isDraggable: boolean;
    cardDragProps: {
      draggable?: boolean;
      onDragStart?: (event: React.DragEvent<HTMLElement>) => void;
      onDragEnd?: (event: React.DragEvent<HTMLElement>) => void;
    };
  };
  onOpenDetails: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: TaskStatus) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canChangeStatus?: boolean;
  canReopen?: boolean;
}) {
  const primaryMetaCards = [
    {
      key: "due",
      icon: CalendarDays,
      label: "Due",
      value: formatReadableDate(task.dueDate),
      toneClassName: "bg-neutral-50 dark:bg-neutral-dark-200",
      labelClassName: "text-neutral-500 dark:text-neutral-dark-700",
      valueClassName: "text-neutral-700 dark:text-neutral-dark-900",
    },
    task.status === "completed"
      ? {
        key: "completed",
        icon: CheckCircle2,
        label: "Completed In",
        value: formatTaskDuration(task.completedIn),
        toneClassName: "border border-green-200 bg-green-50/70 dark:border-green-800 dark:bg-green-500/10",
        labelClassName: "text-green-700 dark:text-green-300",
        valueClassName: "font-medium text-green-800 dark:text-green-200",
      }
      : {
        key: "updated",
        icon: History,
        label: "Updated",
        value: formatReadableDateTime(task.updatedAt),
        toneClassName: "bg-neutral-50 dark:bg-neutral-dark-200",
        labelClassName: "text-neutral-500 dark:text-neutral-dark-700",
        valueClassName: "text-neutral-700 dark:text-neutral-dark-900",
      },
  ];

  const statusActions = ([
    { status: "inprogress", label: "In Progress", icon: Play },
    { status: "pause", label: "Pause", icon: Pause },
    { status: "completed", label: "Complete", icon: CheckCircle2 },
    { status: "cancelled", label: "Cancel", icon: Ban },
  ] as const)
    .filter((action) => canTaskMoveToStatus(task.status, action.status))
    .filter((action) => {
      if (
        (task.status === "completed" || task.status === "cancelled") &&
        ((action.status as string) === "todo" || action.status === "inprogress")
      ) {
        return canReopen;
      }
      return true;
    });

  return (
    <div
      className={`card w-full rounded-xl border p-2 shadow-[0_8px_22px_rgba(15,23,42,0.08)] transition-all hover:shadow-[0_12px_28px_rgba(15,23,42,0.12)] ${taskBoardCardSurfaceStyles[task.status]} ${dragState.isDraggable ? "cursor-grab active:cursor-grabbing" : ""} ${dragState.isDragging ? "scale-[0.985] rotate-[1deg] opacity-70 shadow-[0_24px_44px_rgba(15,23,42,0.18)]" : ""}`}
      {...dragState.cardDragProps}
    >
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2">
            {dragState.isDraggable ? (
              <span
                className="mt-0.5 inline-flex items-center justify-center rounded-md p-1 opacity-45 transition-opacity hover:opacity-80"
                aria-hidden="true"
              >
                <GripVertical className="h-4 w-4" />
              </span>
            ) : null}
            <div className="min-w-0">
              <button
                type="button"
                className="max-w-full truncate text-left text-[13px] font-semibold leading-4.5 text-neutral-900 decoration-brand-500 decoration-2 underline-offset-4 transition-colors hover:text-brand-600 hover:underline dark:text-neutral-dark-950 dark:hover:text-brand-300"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpenDetails();
                }}
                title={`Open ${task.title}`}
              >
                {task.title}
              </button>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.05em] text-neutral-500 dark:text-neutral-dark-700">
                Project
              </p>
              <p className="truncate text-[10.5px] text-neutral-700 dark:text-neutral-dark-900">
                {task.projectName || "-"}
              </p>
            </div>
          </div>
          <span className={taskPriorityBadgeStyles[task.priority]}>{formatTaskPriority(task.priority)}</span>
        </div>

        <div className="mt-2 rounded-lg bg-neutral-50/70 px-2.5 py-2 dark:bg-neutral-dark-200/70">
          <p className="text-[9px] font-semibold uppercase tracking-[0.05em] text-neutral-500 dark:text-neutral-dark-700">
            Description
          </p>
          <p className="mt-1 line-clamp-2 text-[10.5px] leading-4 text-neutral-600 dark:text-neutral-dark-700">
            {getTaskDescriptionPreview(task.description, "No description provided...")}
          </p>
        </div>

        <div className="mt-2 rounded-xl border border-neutral-200/80 bg-white/70 px-2 py-1.5 dark:border-neutral-dark-300 dark:bg-neutral-dark-100/70">
          <TaskAssigneeChip
            assignedTo={task.assignedTo}
            assignedToId={task.assignedToId}
            assigneeEmail={task.assigneeEmail}
            assigneeAvatarUrl={task.assigneeAvatarUrl}
            compact
          />
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {primaryMetaCards.map((metaCard) => {
            const Icon = metaCard.icon;

            return (
              <div key={metaCard.key} className={`min-w-0 rounded-lg px-2 py-1.5 ${metaCard.toneClassName}`}>
                <span className={`inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.04em] ${metaCard.labelClassName}`}>
                  <Icon className="h-3 w-3" />
                  {metaCard.label}
                </span>
                <p className={`mt-1 break-words text-[10.5px] leading-4 ${metaCard.valueClassName}`}>
                  {metaCard.value}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-neutral-200/80 pt-2 text-[10.5px] dark:border-neutral-dark-300/80">
          {canChangeStatus ? statusActions.map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.status}
                type="button"
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${taskActionButtonStyles[action.status]}`}
                onClick={(event) => {
                  event.stopPropagation();
                  onStatusChange(action.status);
                }}
              >
                <Icon className="h-3 w-3" />
                {action.label}
              </button>
            );
          }) : null}
          {canEdit ? (
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] text-neutral-800 transition-colors hover:border-neutral-300 hover:bg-neutral-50 disabled:opacity-60 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-300"
              onClick={(event) => {
                event.stopPropagation();
                onEdit();
              }}
            >
              <PencilLine className="h-3 w-3" />
              Edit
            </button>
          ) : null}
          {canDelete ? (
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-red-100 px-2.5 py-1 text-[11px] text-red-800 transition-colors hover:border-red-400 hover:bg-red-200 disabled:opacity-60"
              onClick={(event) => {
                event.stopPropagation();
                onDelete();
              }}
            >
              <Trash2 className="h-3 w-3" />
              Delete
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
