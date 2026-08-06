import CommonKanbanBoard from "@/components/common/CommonKanbanBoard";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import CommonFilterPanel, { type FilterValues, TODAY_INPUT_DATE } from "@/components/core/table/CommonFilterPanel";
import CommonTable, { type CommonColumnConfig } from "@/components/core/table/CommonTable";
import appToast from "@/components/common/toast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  openTaskEdit,
  openTaskCreate,
  resetTaskModuleFilters,
  setSearch,
  setTaskAssigneeFilter,
  setTaskCreatedByFilter,
  setTaskCommonFilters,
  setTaskFilter,
  setTaskMineOnly,
  setTaskPage,
  setTaskPageSize,
  setTaskProjectFilter,
  setTaskView,
  type Task,
  type TaskStatus,
} from "@/store/taskSlice";
import { useMemo, useState, useCallback } from "react";
import { useTaskListBoardViewportSync } from "@/hooks/useViewportPrimaryViewSync";
import { useWindowSize } from "usehooks-ts";
import { useNavigate } from "react-router-dom";
import TaskCreateDrawer from "./TaskCreateDrawer";
import TaskReopenDialog from "./TaskReopenDialog";
import {
  TaskBoardCard,
  TaskBoardPageSkeleton,
  TaskBoardToolbar,
  TaskListPageSkeleton,
  TaskListToolbar,
} from "./taskUi";
import {
  canAssignTasks,
  canReadAllTasks,
  canChangeTaskStatus,
  canEditAssignedTaskFields,
  canCreateTasks,
  canDeleteTasks,
  canReopenTask,
  canCancelTask,
  createTaskColumns,
  canTaskMoveToStatus,
  formatTaskStatus,
  taskBoardColumns,
  taskStatusTabs,
} from "./taskUiShared";
import {
  useGetTaskListQuery,
  useGetTaskKanbanInfiniteQuery,
  useGetTaskAssigneesQuery,
  useBulkUpdateTasksMutation,
  useDeleteTaskMutation,
  useUpdateTaskStatusMutation,
  type TaskListFilters,
} from "@/services/operations/tasksAPI";
import { useGetProjectLookupQuery } from "@/services/operations/project/api";
import type { Option } from "@/components/common/AsyncSelect";
import { useRef } from "react";

const TASK_STATUS_FILTER_MAP: Record<string, "all" | TaskStatus> = {
  all: "all",
  todo: "todo",
  inprogress: "inprogress",
  pending: "pause",
  pendding: "pause",
  pause: "pause",
  paused: "pause",
  completed: "completed",
  cancelled: "cancelled",
  canceled: "cancelled",
  cancele: "cancelled",
};

const normalizeTaskStatusFilter = (value: string): "all" | TaskStatus => {
  const normalized = value.trim().toLowerCase().replace(/[\s_-]+/g, "");
  return TASK_STATUS_FILTER_MAP[normalized] ?? "all";
};

// function filterTasks(tasks: Task[], search: string, activeFilter: string, filters: TaskPageFilters) {
//   const normalizedSearch = search.trim().toLowerCase();

//   return tasks.filter((task) => {
//     const matchesStatus = activeFilter === "all" || task.status === activeFilter;
//     const matchesSearch =
//       normalizedSearch.length === 0 ||
//       [task.title, task.description, task.assignedTo, task.projectId]
//         .filter(Boolean)
//         .join(" ")
//         .toLowerCase()
//         .includes(normalizedSearch);
//     const matchesPriority = !filters.priority || task.priority === filters.priority;
//     const matchesDueDate =
//       !filters.dueDate ||
//       (filters.dueDate === "today" && Boolean(task.dueDate)) ||
//       (filters.dueDate === "week" && Boolean(task.dueDate)) ||
//       (filters.dueDate === "month" && Boolean(task.dueDate));

//     return matchesStatus && matchesSearch && matchesPriority && matchesDueDate;
//   });
// }

export default function TaskPage() {
  const formatDateBoundary = (date: Date) => {
    const pad = (value: number, size = 2) => String(value).padStart(size, "0");
    const offsetMinutes = -date.getTimezoneOffset();
    const sign = offsetMinutes >= 0 ? "+" : "-";
    const absoluteOffsetMinutes = Math.abs(offsetMinutes);
    const offsetHours = Math.floor(absoluteOffsetMinutes / 60);
    const offsetRemainderMinutes = absoluteOffsetMinutes % 60;

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}${sign}${pad(offsetHours)}:${pad(offsetRemainderMinutes)}`;
  };

  const toDateBoundary = (value: string, boundary: "start" | "end") => {
    const [year, month, day] = value.split("-").map(Number);
    if (!year || !month || !day) return undefined;

    const date = boundary === "start"
      ? new Date(year, month - 1, day, 0, 0, 0, 0)
      : new Date(year, month - 1, day, 23, 59, 59, 999);

    return formatDateBoundary(date);
  };

  const dispatch = useAppDispatch();
  useTaskListBoardViewportSync(dispatch);
  const navigate = useNavigate();
  const { width: windowWidth } = useWindowSize();
  const isMobile = windowWidth > 0 && windowWidth < 768;
  const {
    activeFilter,
    search,
    view,
    createOpen,
    editingTaskId,
    commonFilters,
    selectedProjectId,
    selectedAssigneeId,
    selectedCreatedById,
    mineOnly,
    page,
    pageSize,
  } = useAppSelector((state) => state.tasks);
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [reopenTaskTarget, setReopenTaskTarget] = useState<{task: Task, status: Task["status"]} | null>(null);
  const columnPanelRef = useRef<{ openPanel: () => void }>(null);
  const [taskPendingDelete, setTaskPendingDelete] = useState<Task | null>(null);
  const [bulkTaskDeleteOpen, setBulkTaskDeleteOpen] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [bulkAssignedTo, setBulkAssignedTo] = useState("");
  const [localSearch, setLocalSearch] = useState(search);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filters = commonFilters as FilterValues;

  const handleSearchChange = useCallback((value: string) => {
    setLocalSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      dispatch(setSearch(value));
      dispatch(setTaskPage(1));
    }, 400);
  }, [dispatch]);

  const priorityFilter = useMemo(() => {
    const raw = String(commonFilters.priority || "");
    const allowed = ["low", "medium", "high", "urgent"] as const;
    return allowed.includes(raw as (typeof allowed)[number]) ? (raw as (typeof allowed)[number]) : undefined;
  }, [commonFilters.priority]);
  const dateFilter = (key: string, boundary: "start" | "end") => {
    const raw = String(commonFilters[key] || "");
    return raw ? toDateBoundary(raw, boundary) : undefined;
  };
  const sortByFilter = useMemo(() => {
    const raw = String(commonFilters.sortBy || "");
    const allowed = ["created_at", "updated_at", "due_date", "title", "status", "priority"] as const;
    return allowed.includes(raw as (typeof allowed)[number]) ? (raw as (typeof allowed)[number]) : undefined;
  }, [commonFilters.sortBy]);
  const sortOrderFilter = useMemo(() => {
    const raw = String(commonFilters.sortOrder || "");
    return raw === "asc" || raw === "desc" ? raw : undefined;
  }, [commonFilters.sortOrder]);

  const apiFilters: TaskListFilters = {
    status: view === "list" && activeFilter !== "all" ? activeFilter : undefined,
    priority: priorityFilter,
    search: search.trim() || undefined,
    mineOnly,
    projectId: selectedProjectId || undefined,
    assignedTo: selectedAssigneeId || undefined,
    createdBy: selectedCreatedById || undefined,
    dueDateFrom: dateFilter("dueDateFrom", "start"),
    dueDateTo: dateFilter("dueDateTo", "end"),
    startDateFrom: dateFilter("startDateFrom", "start"),
    startDateTo: dateFilter("startDateTo", "end"),
    endDateFrom: dateFilter("endDateFrom", "start"),
    endDateTo: dateFilter("endDateTo", "end"),
    createdAtFrom: dateFilter("createdAtFrom", "start"),
    createdAtTo: dateFilter("createdAtTo", "end"),
    updatedAtFrom: dateFilter("updatedAtFrom", "start"),
    updatedAtTo: dateFilter("updatedAtTo", "end"),
    sortBy: sortByFilter,
    sortOrder: sortOrderFilter,
    page,
    pageSize,
  };

  const {
    data: listData,
    isLoading: isListLoading,
    isFetching: isListFetching,
  } = useGetTaskListQuery({ ...apiFilters, enabled: view === "list" } as any);

  const {
    data: kanbanData,
    isLoading: isKanbanLoading,
    isFetching: isKanbanFetching,
    fetchNextPage: fetchNextKanbanPage,
    hasNextPage: hasNextKanbanPage,
    isFetchingNextPage: isFetchingNextKanbanPage,
  } = useGetTaskKanbanInfiniteQuery({ ...apiFilters, pageSize: 10, enabled: view === "board" } as any);
  const updateStatusMutation = useUpdateTaskStatusMutation();
  const bulkUpdateTasksMutation = useBulkUpdateTasksMutation();
  const deleteTaskMutation = useDeleteTaskMutation();
  const permissionContext = useMemo(
    () => ({ currentUserId, currentUserRole, permissions }),
    [currentUserId, currentUserRole, permissions],
  );
  const allowTaskAssign = canAssignTasks(permissionContext);
  const allowTaskReadAll = canReadAllTasks(permissionContext);
  const allowTaskCreate = canCreateTasks(permissionContext);
  const allowTaskDelete = canDeleteTasks(permissionContext);
  const allowUserRead = Boolean(
    currentUserRole === "super_admin" ||
    permissions?.includes("*") ||
    permissions?.includes("user:read") ||
    permissions?.includes("user:read:all") ||
    permissions?.includes("read-user")
  );
  const allowAssigneeFilter = allowTaskReadAll;
  const allowCreatedByFilter = allowTaskReadAll || allowUserRead;
  const { data: assignees = [] } = useGetTaskAssigneesQuery(
    allowTaskAssign || allowAssigneeFilter || allowCreatedByFilter,
  );
  const { data: projects = [] } = useGetProjectLookupQuery(true);

  const isTaskLoading = view === "list" ? isListLoading : isKanbanLoading;
  const isTaskFetching = view === "list" ? isListFetching : isKanbanFetching;

  const tasks = useMemo(() => {
    if (view === "list") return listData?.tasks ?? [];
    return kanbanData?.pages.flatMap((page) => page.tasks) ?? [];
  }, [view, listData, kanbanData]);

  const pagination = view === "list" ? listData?.pagination : kanbanData?.pages[0]?.pagination;
  const countsByStatus = kanbanData?.pages[0]?.countsByStatus;

  const total = pagination?.total ?? tasks.length;
  const totalPages = pagination?.totalPages ?? Math.max(1, Math.ceil(total / pageSize));
  const assigneeOptions = useMemo(
    () => assignees.map((user) => ({ value: user.id, label: user.full_name || user.email })),
    [assignees],
  );
  const projectOptions = useMemo<Option[]>(
    () => projects.map((project) => ({ value: project.id, label: project.name })),
    [projects],
  );
  const selectedProjectLabel = useMemo(
    () => projectOptions.find((option) => option.value === selectedProjectId)?.label ?? "",
    [projectOptions, selectedProjectId],
  );
  const selectedAssigneeLabel = useMemo(
    () => assigneeOptions.find((option) => option.value === selectedAssigneeId)?.label ?? "",
    [assigneeOptions, selectedAssigneeId],
  );
  const selectedCreatedByLabel = useMemo(
    () => assigneeOptions.find((option) => option.value === selectedCreatedById)?.label ?? "",
    [assigneeOptions, selectedCreatedById],
  );
  const filterPanelValues = useMemo(
    () => ({
      ...filters,
      projectId: selectedProjectLabel,
      assignedTo: selectedAssigneeLabel,
      createdBy: selectedCreatedByLabel,
      ...(view === "list" ? { status: activeFilter } : {}),
    }),
    [activeFilter, filters, selectedAssigneeLabel, selectedCreatedByLabel, selectedProjectLabel, view],
  );

  const resolveOptionValue = useCallback((options: Option[], value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return "";
    return options.find((option) => option.label === trimmed || option.value === trimmed)?.value ?? "";
  }, []);

  const handleTaskPanelFiltersChange = useCallback(
    (next: FilterValues) => {
      const n = { ...next };
      const projectId = resolveOptionValue(projectOptions, String(n.projectId ?? ""));
      const assignedTo = resolveOptionValue(assigneeOptions, String(n.assignedTo ?? ""));
      const createdBy = resolveOptionValue(assigneeOptions, String(n.createdBy ?? ""));
      const status = normalizeTaskStatusFilter(String(n.status ?? ""));
      delete n.projectId;
      delete n.assignedTo;
      delete n.createdBy;
      delete n.status;
      dispatch(setTaskProjectFilter(projectId));
      dispatch(setTaskAssigneeFilter(assignedTo));
      dispatch(setTaskCreatedByFilter(createdBy));
      if (view === "list") {
        dispatch(setTaskFilter(status));
      }
      dispatch(setTaskCommonFilters(n));
    },
    [assigneeOptions, dispatch, projectOptions, resolveOptionValue, view],
  );
  const loadProjectFilterOptions = useCallback(
    async (inputValue: string) => {
      const raw = inputValue.trim();
      const q = raw.toLowerCase();
      const toDisplayOption = (option: Option) => ({ value: option.label, label: option.label });
      if (!q) return projectOptions.slice(0, 100).map(toDisplayOption);
      const byId = projectOptions.find((o) => o.value === raw);
      if (byId) return [toDisplayOption(byId)];
      return projectOptions
        .filter((o) => o.label.toLowerCase().includes(q))
        .slice(0, 100)
        .map(toDisplayOption);
    },
    [projectOptions],
  );

  const loadAssigneeFilterOptions = useCallback(
    async (inputValue: string) => {
      const raw = inputValue.trim();
      const q = raw.toLowerCase();
      const toDisplayOption = (option: Option) => ({ value: option.label, label: option.label });
      if (!q) return assigneeOptions.slice(0, 100).map(toDisplayOption);
      const byId = assigneeOptions.find((o) => o.value === raw);
      if (byId) return [toDisplayOption(byId)];
      return assigneeOptions
        .filter((o) => o.label.toLowerCase().includes(q))
        .slice(0, 100)
        .map(toDisplayOption);
    },
    [assigneeOptions],
  );

  const loadPriorityOptions = useCallback(async (inputValue = "") => {
    const options = [
      { value: "low", label: "Low" },
      { value: "medium", label: "Medium" },
      { value: "high", label: "High" },
      { value: "urgent", label: "Urgent" },
    ];

    if (!inputValue.trim()) return options;
    const query = inputValue.trim().toLowerCase();
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(query) || option.value.toLowerCase().includes(query),
    );
  }, []);

  const loadStatusOptions = useCallback(async (inputValue = "") => {
    const options = [
      { value: "all", label: "All Statuses" },
      { value: "todo", label: "To Do" },
      { value: "inprogress", label: "In Progress" },
      { value: "pause", label: "Pending" },
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ];

    if (!inputValue.trim()) return options;
    const query = inputValue.trim().toLowerCase();
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(query) || option.value.toLowerCase().includes(query),
    );
  }, []);

  const loadSortByOptions = useCallback(async (inputValue = "") => {
    const options = [
      { value: "created_at", label: "Created At" },
      { value: "updated_at", label: "Updated At" },
      { value: "due_date", label: "Due Date" },
      { value: "title", label: "Title" },
      { value: "status", label: "Status" },
      { value: "priority", label: "Priority" },
    ];

    if (!inputValue.trim()) return options;
    const query = inputValue.trim().toLowerCase();
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(query) || option.value.toLowerCase().includes(query),
    );
  }, []);

  const loadSortOrderOptions = useCallback(async (inputValue = "") => {
    const options = [
      { value: "desc", label: "Descending" },
      { value: "asc", label: "Ascending" },
    ];

    if (!inputValue.trim()) return options;
    const query = inputValue.trim().toLowerCase();
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(query) || option.value.toLowerCase().includes(query),
    );
  }, []);

  const taskFilterFields = useMemo(
    () => {
      const projectField = {
        key: "projectId",
        label: "Project",
        type: "select" as const,
        placeholder: "All projects",
        asyncLoadOptions: loadProjectFilterOptions,
      };
      const assigneeField = {
        key: "assignedTo",
        label: "Assignee",
        type: "select" as const,
        placeholder: "All assignees",
        asyncLoadOptions: loadAssigneeFilterOptions,
      };
      const statusField = {
        key: "status",
        label: "Status",
        type: "select" as const,
        placeholder: "All statuses",
        asyncLoadOptions: loadStatusOptions,
      };
      const baseFields = [
      {
        key: "priority",
        label: "Priority",
        type: "select" as const,
        asyncLoadOptions: loadPriorityOptions,
      },
      {
        key: "dueDateFrom",
        label: "Due Date From",
        type: "date" as const,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "dueDateTo",
        label: "Due Date To",
        type: "date" as const,
        min: (currentFilters: FilterValues) => currentFilters.dueDateFrom || undefined,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "startDateFrom",
        label: "Start Date From",
        type: "date" as const,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "startDateTo",
        label: "Start Date To",
        type: "date" as const,
        min: (currentFilters: FilterValues) => currentFilters.startDateFrom || undefined,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "endDateFrom",
        label: "End Date From",
        type: "date" as const,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "endDateTo",
        label: "End Date To",
        type: "date" as const,
        min: (currentFilters: FilterValues) => currentFilters.endDateFrom || undefined,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "createdAtFrom",
        label: "Created At From",
        type: "date" as const,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "createdAtTo",
        label: "Created At To",
        type: "date" as const,
        min: (currentFilters: FilterValues) => currentFilters.createdAtFrom || undefined,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "updatedAtFrom",
        label: "Updated At From",
        type: "date" as const,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "updatedAtTo",
        label: "Updated At To",
        type: "date" as const,
        min: (currentFilters: FilterValues) => currentFilters.updatedAtFrom || undefined,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "sortBy",
        label: "Sort By",
        type: "select" as const,
        asyncLoadOptions: loadSortByOptions,
      },
      {
        key: "sortOrder",
        label: "Sort Order",
        type: "select" as const,
        asyncLoadOptions: loadSortOrderOptions,
      },
      ];
      const createdByField = {
        key: "createdBy",
        label: "Created By",
        type: "select" as const,
        placeholder: "All creators",
        asyncLoadOptions: loadAssigneeFilterOptions,
      };
      const scopedFields = [
        projectField,
        ...(allowAssigneeFilter ? [assigneeField] : []),
        ...(allowCreatedByFilter && !mineOnly ? [createdByField] : []),
        ...baseFields,
      ];
      return view === "list" ? [statusField, ...scopedFields] : scopedFields;
    },
    [
      allowAssigneeFilter,
      allowCreatedByFilter,
      mineOnly,
      loadAssigneeFilterOptions,
      loadProjectFilterOptions,
      loadPriorityOptions,
      loadStatusOptions,
      loadSortByOptions,
      loadSortOrderOptions,
      view,
    ],
  );

  const handleEditTask = useMemo(
    () => (task: Task) => {
      dispatch(openTaskEdit(task.id));
    },
    [dispatch],
  );

  const handleOpenTaskDetails = useMemo(
    () => (task: Task) => {
      navigate(`/tasks/${task.id}`);
    },
    [navigate],
  );

  const handleDeleteTask = useMemo(
    () => (task: Task) => {
      setTaskPendingDelete(task);
    },
    [],
  );

  const TASK_ENTITY_KEY = "tasks";
  const getTaskColumnsKey = (entity: string) => `${entity}TableColumns`;
  const getTaskColumnOrderKey = (entity: string) => `${entity}TableColumnOrder`;

  const defaultColumns = useMemo(
    () =>
      createTaskColumns({
        onEdit: handleEditTask,
        onDelete: allowTaskDelete ? handleDeleteTask : undefined,
        canEdit: (task) => canEditAssignedTaskFields(task, permissionContext),
        canDelete: () => allowTaskDelete,
        onOpenDetails: handleOpenTaskDetails,
        pinTitleColumn: !isMobile,
      }),
    [allowTaskDelete, handleEditTask, handleDeleteTask, handleOpenTaskDetails, isMobile, permissionContext],
  );

  const getStoredTaskColumns = useCallback((defaultCols: CommonColumnConfig[]): CommonColumnConfig[] => {
    if (typeof window === "undefined") return defaultCols;
    try {
      const savedVisibility = window.localStorage.getItem(getTaskColumnsKey(TASK_ENTITY_KEY));
      let cols = defaultCols;
      if (savedVisibility) {
        const parsed: Array<{ field: string; visible: boolean }> = JSON.parse(savedVisibility);
        cols = defaultCols.map((col) => {
          const saved = parsed.find((s) => s.field === col.field);
          return saved ? { ...col, visible: saved.visible } : col;
        });
      }
      const savedOrder = window.localStorage.getItem(getTaskColumnOrderKey(TASK_ENTITY_KEY));
      if (!savedOrder) return cols;
      const order: string[] = JSON.parse(savedOrder);
      return [...cols].sort((a, b) => {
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
  }, []);

  const [columns, setColumns] = useState<CommonColumnConfig[]>(() => getStoredTaskColumns(defaultColumns));

  const handleColumnsChange = useCallback((updatedColumns: CommonColumnConfig[]) => {
    setColumns(updatedColumns);
    if (typeof window === "undefined") return;
    window.localStorage.setItem(
      getTaskColumnsKey(TASK_ENTITY_KEY),
      JSON.stringify(updatedColumns.map(({ field, visible }) => ({ field, visible }))),
    );
    window.localStorage.setItem(
      getTaskColumnOrderKey(TASK_ENTITY_KEY),
      JSON.stringify(updatedColumns.map(({ field }) => field)),
    );
  }, []);

  const handleResetColumns = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(getTaskColumnsKey(TASK_ENTITY_KEY));
      window.localStorage.removeItem(getTaskColumnOrderKey(TASK_ENTITY_KEY));
    }
    setColumns(defaultColumns);
  }, [defaultColumns]);

  const explainBlockedTaskStatusChange = (task: Task, targetStatus: Task["status"]) => {
    if (!canChangeTaskStatus(task, permissionContext)) {
      appToast.info(`You cannot move ${task.title} because you do not have permission to change its status.`);
      return;
    }

    if (!canTaskMoveToStatus(task.status, targetStatus)) {
      appToast.info(
        `${task.title} cannot move from ${formatTaskStatus(task.status)} to ${formatTaskStatus(targetStatus)}. Please use an allowed next status.`,
      );
    }
  };

  const handleTaskStatusChange = (task: Task, status: Task["status"]) => {
    // Special handling for cancel operations
    if (status === "cancelled") {
      if (!canCancelTask(task, permissionContext)) {
        appToast.error("You do not have permission to cancel this task.");
        return;
      }
    } else if (!canChangeTaskStatus(task, permissionContext)) {
      explainBlockedTaskStatusChange(task, status);
      return;
    }

    if (!canTaskMoveToStatus(task.status, status)) {
      explainBlockedTaskStatusChange(task, status);
      return;
    }

    if ((task.status === "completed" || task.status === "cancelled") && (status === "todo" || status === "inprogress")) {
      if (!canReopenTask(task, permissionContext)) {
        appToast.error("Only the task creator can reopen this task.");
        return;
      }

      setReopenTaskTarget({ task, status });
      return;
    }

    updateStatusMutation.mutate(
      { id: task.id, status },
      {
        onSuccess: () => {
          appToast.success(`${task.title} moved to ${formatTaskStatus(status)}.`);
        },
      },
    );
  };

  if (isTaskLoading && tasks.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col pb-4 md:pb-6">
        {view === "list" ? <TaskListPageSkeleton /> : <TaskBoardPageSkeleton />}
      </div>
    );
  }

  return (
    <div className="flex h-full max-h-full min-h-0 flex-col overflow-hidden">
      <CommonFilterPanel
        open={filterPanelOpen}
        onClose={() => setFilterPanelOpen(false)}
        filterFields={taskFilterFields}
        filters={filterPanelValues}
        onFiltersChange={handleTaskPanelFiltersChange}
        onApplyFilters={() => {
          dispatch(setTaskPage(1));
          setFilterPanelOpen(false);
        }}
        onClearFilters={() => {
          dispatch(resetTaskModuleFilters());
        }}
        entityKey="tasks"
        title="Task Filters"
      />
      <div className="flex min-h-0 flex-1 flex-col space-y-4 overflow-hidden">
        {view === "list" ? (
          <>
            <div className="shrink-0">
              <TaskListToolbar
                search={localSearch}
                onSearchChange={handleSearchChange}
                view={view}
                onViewChange={(value) => dispatch(setTaskView(value))}
                onOpenCreate={() => dispatch(openTaskCreate())}
                onOpenFilters={() => setFilterPanelOpen(true)}
                onOpenColumns={() => columnPanelRef.current?.openPanel()}
                canAssign={allowTaskAssign}
                canDelete={allowTaskDelete}
                canCreate={allowTaskCreate}
                statusTabs={taskStatusTabs}
                selectedStatus={activeFilter}
                onStatusChange={(value) => {
                  dispatch(setTaskFilter(value as typeof activeFilter));
                  dispatch(setTaskPage(1));
                }}
                showMineOnlyToggle={allowTaskReadAll}
                mineOnly={mineOnly}
                onToggleMineOnly={() => {
                  dispatch(setTaskMineOnly(!mineOnly));
                  dispatch(setTaskPage(1));
                }}
                selectedTaskCount={selectedTaskIds.length}
                assigneeOptions={assigneeOptions}
                bulkAssignedTo={bulkAssignedTo}
                onBulkAssignedToChange={setBulkAssignedTo}
                bulkAssignLoading={bulkUpdateTasksMutation.isPending}
                onBulkDelete={() => setBulkTaskDeleteOpen(true)}
                bulkDeleteLoading={deleteTaskMutation.isPending}
                onApplyBulkAssign={() => {
                  bulkUpdateTasksMutation.mutate(
                    {
                      taskIds: selectedTaskIds,
                      assigned_to: bulkAssignedTo || undefined,
                    },
                    {
                      onSuccess: () => {
                        setSelectedTaskIds([]);
                        setBulkAssignedTo("");
                      },
                    },
                  );
                }}
              />
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <CommonTable
                entityKey="tasks"
                refColumnPanel={columnPanelRef}
                columns={columns}
                defaultColumns={defaultColumns}
                loading={isTaskFetching}
                pinSelectionColumn={!isMobile}
                columnFlexGrow={false}
                columnSelectorTitle="Task Columns"
                data={tasks}
                className="rounded-xl inventory-table-surface"
                onColumnsChange={handleColumnsChange}
                onResetColumns={handleResetColumns}
                page={page}
                pageSize={pageSize}
                total={total}
                totalPages={totalPages}
                onSelectionChanged={setSelectedTaskIds}
                getRowId={(params: { data: { id: string } }) => params.data.id}
                onPageChange={(nextPage: number, nextPageSize: number) => {
                  dispatch(setTaskPage(nextPage));
                  dispatch(setTaskPageSize(nextPageSize));
                }}
              />
            </div>
          </>
        ) : (
          <>
            <div className="shrink-0 space-y-2">
              <TaskBoardToolbar
                search={localSearch}
                onSearchChange={handleSearchChange}
                view={view}
                onViewChange={(value) => dispatch(setTaskView(value))}
                onOpenCreate={() => dispatch(openTaskCreate())}
                onOpenFilters={() => setFilterPanelOpen(true)}
                canCreate={allowTaskCreate}
                showMineOnlyToggle={allowTaskReadAll}
                mineOnly={mineOnly}
                onToggleMineOnly={() => {
                  dispatch(setTaskMineOnly(!mineOnly));
                  dispatch(setTaskPage(1));
                }}
              />
            </div>
            <div className="min-h-0 flex-1 overflow-hidden pt-1">
              <CommonKanbanBoard
                className="h-full pb-4"
                columns={taskBoardColumns.map(col => ({
                  ...col,
                  count: countsByStatus?.[col.key] || 0
                }))}
                items={tasks}
                columnHeightClassName="h-[max(28rem,calc(100dvh-19rem))] md:h-[min(74vh,840px)] md:min-h-[640px]"
                initialVisibleItemsCount={24}
                visibleItemsStep={16}
                enableInfiniteScroll={true}
                onLoadMoreItems={() => {
                  if (hasNextKanbanPage && !isFetchingNextKanbanPage) {
                    fetchNextKanbanPage();
                  }
                }}
                getColumnKey={(task) => task.status}
                isItemDraggable={(task) => {
                  if (task.status === "completed" || task.status === "cancelled") {
                    return canReopenTask(task, permissionContext);
                  }
                  return canChangeTaskStatus(task, permissionContext) &&
                    (canTaskMoveToStatus(task.status, "todo") ||
                     canTaskMoveToStatus(task.status, "inprogress") ||
                     canTaskMoveToStatus(task.status, "pause") ||
                     canTaskMoveToStatus(task.status, "completed") ||
                     canTaskMoveToStatus(task.status, "cancelled"));
                }}
                canMoveItemToColumn={(task, columnKey) => {
                  if (task.status === "completed" || task.status === "cancelled") {
                    if (!canReopenTask(task, permissionContext)) return false;
                  }
                  return canChangeTaskStatus(task, permissionContext) &&
                         canTaskMoveToStatus(task.status, columnKey as Task["status"]);
                }}
                onInvalidDropAttempt={(itemId, columnKey) => {
                  const task = tasks.find((entry) => entry.id === itemId);
                  if (!task) return;
                  explainBlockedTaskStatusChange(task, columnKey as Task["status"]);
                }}
                onMoveItem={(itemId, columnKey) =>
                  {
                    const task = tasks.find((entry) => entry.id === itemId);
                    if (task) {
                      handleTaskStatusChange(task, columnKey as Task["status"]);
                    }
                  }}
                renderCard={(task, dragState) => (
                  <TaskBoardCard
                    task={task}
                    dragState={dragState}
                    onOpenDetails={() => navigate(`/tasks/${task.id}`)}
                    onEdit={() => dispatch(openTaskEdit(task.id))}
                    onDelete={() => handleDeleteTask(task)}
                    onStatusChange={(status) => handleTaskStatusChange(task, status)}
                    canEdit={canEditAssignedTaskFields(task, permissionContext)}
                    canDelete={allowTaskDelete}
                    canChangeStatus={canChangeTaskStatus(task, permissionContext)}
                    canReopen={canReopenTask(task, permissionContext)}
                  />
                )}
              />
            </div>
          </>
        )}
      </div>

      <TaskCreateDrawer key={createOpen ? (editingTaskId ?? "new") : "closed"} />
      <ConfirmationDialog
        open={Boolean(taskPendingDelete)}
        onClose={() => {
          if (deleteTaskMutation.isPending) return;
          setTaskPendingDelete(null);
        }}
        onConfirm={() => {
          if (!taskPendingDelete) return;
          deleteTaskMutation.mutate(taskPendingDelete.id, {
            onSuccess: () => {
              setTaskPendingDelete(null);
            },
            onError: () => {
              setTaskPendingDelete(null);
            },
          });
        }}
        title="Delete Task"
        message={
          taskPendingDelete
            ? `Are you sure you want to delete "${taskPendingDelete.title}"? This action cannot be undone.`
            : ""
        }
        confirmText="Delete Task"
        cancelText="Keep Task"
        type="danger"
        isLoading={deleteTaskMutation.isPending}
      />
      <ConfirmationDialog
        open={bulkTaskDeleteOpen}
        onClose={() => {
          if (!deleteTaskMutation.isPending) {
            setBulkTaskDeleteOpen(false);
          }
        }}
        onConfirm={() => {
          if (selectedTaskIds.length === 0) return;

          deleteTaskMutation.mutate(selectedTaskIds, {
            onSuccess: () => {
              setSelectedTaskIds([]);
              setBulkTaskDeleteOpen(false);
            },
          });
        }}
        title="Delete selected tasks?"
        message={`This will delete ${selectedTaskIds.length} selected task${selectedTaskIds.length === 1 ? "" : "s"} from the current list.`}
        confirmText="Delete Selected"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteTaskMutation.isPending}
      />

      <TaskReopenDialog
        isOpen={Boolean(reopenTaskTarget)}
        task={reopenTaskTarget?.task || null}
        targetStatus={reopenTaskTarget?.status || null}
        onClose={() => setReopenTaskTarget(null)}
        isLoading={updateStatusMutation.isPending}
        onConfirm={(reason) => {
          if (!reopenTaskTarget) return;
          updateStatusMutation.mutate(
            { id: reopenTaskTarget.task.id, status: reopenTaskTarget.status, reopen_reason: reason },
            {
              onSuccess: () => {
                appToast.success(`${reopenTaskTarget.task.title} reopened to ${formatTaskStatus(reopenTaskTarget.status)}.`);
                setReopenTaskTarget(null);
              },
            }
          );
        }}
      />
    </div>
  );
}
