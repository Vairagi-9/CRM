import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock3,
  FolderKanban,
  Pause,
  Play,
  Plus,
  UserRound,
} from "lucide-react";
import PillTabs from "@/components/common/PillTabs";
import Skeleton from "@/components/common/Skeleton";
import CommonToolbar from "@/components/core/table/CommonToolbar";
import { useGetProjectTasksQuery, useGetProjectLookupQuery } from "@/services/operations/project/api";
import type { TaskStatus } from "@/store/taskSlice";
import {
  formatReadableDate,
  formatTaskPriority,
  formatTaskStatus,
  taskPriorityBadgeStyles,
  taskStatusBadgeStyles,
} from "@/pages/tasks/taskUiShared";
import { TaskCreateDrawerPanel } from "@/pages/tasks/TaskCreateDrawer";
import { useGetTaskAssigneesQuery } from "@/services/operations/tasksAPI";
import { useAppSelector } from "@/store/hooks";
import { canAssignTasks } from "@/pages/tasks/taskUiShared";
import { createPortal } from "react-dom";

interface Props {
  projectId: string;
  projectName?: string;
  className?: string;
}

const filterTabs = [
  { key: "all", label: "All" },
  { key: "todo", label: "To Do", icon: <Circle className="h-4 w-4" /> },
  { key: "inprogress", label: "In Progress", icon: <Play className="h-4 w-4" /> },
  { key: "pause", label: "Paused", icon: <Pause className="h-4 w-4" /> },
  { key: "completed", label: "Completed", icon: <CheckCircle2 className="h-4 w-4" /> },
  { key: "cancelled", label: "Cancelled" },
];

const SummaryCard = ({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint: string;
}) => (
  <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-4 dark:border-neutral-800 dark:bg-neutral-900">
    <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
      {label}
    </p>
    <p className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
      {value}
    </p>
    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{hint}</p>
  </div>
);

const TaskInfoTile = ({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) => (
  <div className="rounded-xl border border-neutral-200 bg-white px-3 py-3 dark:border-neutral-800 dark:bg-neutral-900/70">
    <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
      <span className="text-neutral-400 dark:text-neutral-500">{icon}</span>
      <span>{label}</span>
    </div>
    <p className="mt-2 truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
      {value}
    </p>
  </div>
);

const TaskCardSkeleton = () => (
  <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-5 dark:border-neutral-800 dark:bg-neutral-900">
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-3 w-full" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-7 w-20 rounded-full" />
        <Skeleton className="h-7 w-16 rounded-full" />
      </div>
    </div>
    <div className="mt-4 grid gap-3 sm:grid-cols-3">
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
    </div>
  </div>
);

const ProjectTaskTabSkeleton = ({
  className = "col-span-12 lg:col-span-6 scrollbar-hide",
}: {
  className?: string;
}) => (
  <div className={className}>
    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-full max-w-lg" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-24 rounded-full" />
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <TaskCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  </div>
);

const ProjectTaskTab = ({
  projectId,
  className = "col-span-12 lg:col-span-6 scrollbar-hide",
}: Props) => {
  const [createOpen, setCreateOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeFilter, setActiveFilter] = useState<(typeof filterTabs)[number]["key"]>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const normalizedSearch = searchTerm.trim().length >= 2 ? searchTerm.trim() : undefined;

  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const canAssign = canAssignTasks({ currentUserId, currentUserRole, permissions });
  const { data: assignees = [] } = useGetTaskAssigneesQuery(createOpen && canAssign);
  const { data: projects = [] } = useGetProjectLookupQuery(createOpen);

  const preselectedProject = useMemo(
    () => projects.find((p) => p.id === projectId),
    [projects, projectId],
  );

  const createInitialValues = useMemo(
    () => ({
      title: "",
      description: "",
      projectId: preselectedProject?.id ?? projectId,
      assignedTo: "",
      priority: "medium" as const,
      startDate: "",
      startTime: "",
      endDate: "",
      endTime: "",
      dueDate: "",
      estimatedTime: "",
    }),
    [preselectedProject, projectId],
  );

  const { data, isLoading, isFetching } = useGetProjectTasksQuery({
    projectId,
    page,
    limit: pageSize,
    search: normalizedSearch,
    status: activeFilter as TaskStatus | "all",
  });

  const tasks = data?.data ?? [];
  const pagination = data?.meta?.pagination;
  const total = pagination?.total ?? tasks.length;
  const totalPages = Math.max(1, pagination?.totalPages ?? Math.ceil(Math.max(total, 1) / pageSize));

  const taskStats = useMemo(() => {
    const now = new Date();
    const completedCount = tasks.filter((task) => task.status === "completed").length;
    const overdueCount = tasks.filter(
      (task) => task.due_date && new Date(task.due_date) < now && task.status !== "completed",
    ).length;

    return {
      completedCount,
      overdueCount,
    };
  }, [tasks]);

  if (isLoading && !data) {
    return <ProjectTaskTabSkeleton className={className} />;
  }

  return (
    <div className={className}>
      <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="space-y-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Project Tasks
              </h2>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Track all tasks linked to this project in one place.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              Create Task
            </button>
          </div>

          {createOpen &&
            createPortal(
              <div className="fixed inset-0 z-50 bg-neutral-900/35 backdrop-blur-sm dark:bg-neutral-950/70">
                <div className="absolute inset-0" aria-hidden onClick={() => setCreateOpen(false)} />
                <aside className="fixed top-0 right-0 bottom-0 flex h-dvh w-full max-w-[460px] flex-col rounded-none border-y-0 border-r-0 border-l border-neutral-200 bg-white px-4 pb-4 pt-0 shadow-[0_24px_80px_rgba(15,23,42,0.18)] dark:border-neutral-dark-300 dark:bg-neutral-dark-50 dark:shadow-[0_32px_90px_rgba(0,0,0,0.5)] md:px-5 md:pb-5">
                  <TaskCreateDrawerPanel
                    key={`project-task-create-${projectId}-${createOpen}`}
                    initialValues={createInitialValues}
                    assignees={assignees}
                    projects={projects}
                    fixedProjectId={projectId}
                    onClose={() => setCreateOpen(false)}
                    onSuccess={() => queryClient.invalidateQueries({ queryKey: ["project-tasks"] })}
                  />
                </aside>
              </div>,
              document.body,
            )}

          <CommonToolbar
            search={searchTerm}
            onSearchChange={(value) => {
              setSearchTerm(value);
              setPage(1);
            }}
            placeholder="Search task title or description"
            actions={[]}
          />

          {isFetching && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Updating tasks...
            </p>
          )}

          <PillTabs
            tabs={filterTabs}
            selected={activeFilter}
            onChange={(key) => {
              setActiveFilter(key as (typeof filterTabs)[number]["key"]);
              setPage(1);
            }}
            className="bg-transparent p-0 dark:text-neutral-100"
            size="sm"
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <SummaryCard label="Total Tasks" value={total} hint="All tasks for this project" />
            <SummaryCard label="Completed On Page" value={taskStats.completedCount} hint="Finished tasks in current result set" />
            <SummaryCard label="Overdue On Page" value={taskStats.overdueCount} hint="Tasks with due dates already passed" />
          </div>

          {searchTerm.trim().length === 1 && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Type at least 2 characters to search tasks.
            </p>
          )}

          {tasks.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 text-center text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-400">
              <FolderKanban className="mb-3 h-10 w-10 opacity-40" />
              <p className="text-sm font-medium">No tasks found for this project</p>
              <p className="mt-1 text-xs">Tasks mapped to this project will appear here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/tasks/${task.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/tasks/${task.id}`);
                    }
                  }}
                  className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-900 cursor-pointer transition-all duration-200 hover:border-brand-500/50 hover:shadow-sm"
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-semibold text-neutral-900 dark:text-neutral-100">
                            {task.title}
                          </h3>
                          <span className={taskStatusBadgeStyles[task.status]}>
                            {formatTaskStatus(task.status)}
                          </span>
                          <span className={taskPriorityBadgeStyles[task.priority]}>
                            {formatTaskPriority(task.priority)}
                          </span>
                        </div>
                        <p className="mt-3 line-clamp-2 text-sm text-neutral-600 dark:text-neutral-300">
                          {task.description || "No task description added yet."}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <TaskInfoTile
                        label="Assigned To"
                        value={task.assignee_name || "Unassigned"}
                        icon={<UserRound className="h-3.5 w-3.5" />}
                      />
                      <TaskInfoTile
                        label="Due Date"
                        value={formatReadableDate(task.due_date ?? undefined)}
                        icon={<CalendarDays className="h-3.5 w-3.5" />}
                      />
                      <TaskInfoTile
                        label="Estimate"
                        value={
                          task.estimated_time && task.estimated_time > 0
                            ? `${task.estimated_time}h planned`
                            : "Not estimated"
                        }
                        icon={<Clock3 className="h-3.5 w-3.5" />}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-3 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                      <span>Created {formatReadableDate(task.created_at)}</span>
                      <span>{task.creator_name || "Unknown creator"}</span>
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  Showing page {page} of {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    disabled={page <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                    disabled={page >= totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectTaskTab;
