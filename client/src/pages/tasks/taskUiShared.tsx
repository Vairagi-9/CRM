import type { PillTab } from "@/components/common/PillTabs";
import type { CommonKanbanColumn } from "@/components/common/CommonKanbanBoard";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import type { Task, TaskPriority, TaskStatus } from "@/store/taskSlice";
import { Link } from "react-router-dom";
import {
  Ban,
  CheckCircle2,
  Circle,
  Clock3,
  Pause,
  Play,
  Trash2,
  Pencil,
} from "lucide-react";

export interface TaskPageFilters {
  priority: string;
  dueDate: string;
}

export const taskStatusTabs: PillTab[] = [
  { key: "all", label: "All" },
  { key: "todo", label: "To Do", icon: <Circle className="h-4 w-4" /> },
  { key: "inprogress", label: "In Progress", icon: <Play className="h-4 w-4" /> },
  { key: "pause", label: "Paused", icon: <Pause className="h-4 w-4" /> },
  { key: "completed", label: "Completed", icon: <CheckCircle2 className="h-4 w-4" /> },
  { key: "cancelled", label: "Cancelled", icon: <Ban className="h-4 w-4" /> },
];

export const taskBoardColumns: CommonKanbanColumn[] = [
  {
    key: "todo",
    label: "To Do",
    icon: <Circle className="h-4 w-4" />,
    accentClassName: "!border !border-neutral-200 !bg-white dark:!border-neutral-dark-300 dark:!bg-neutral-dark-100",
    bodyClassName: "bg-white-50/80 dark:bg-netural-900",
    headerClassName: "bg-white dark:bg-neutral-dark-100 border-neutral-50 dark:border-neutral-500",
    iconClassName: "!text-neutral-600 dark:!text-neutral-dark-900",
    countClassName: "!border-neutral-200 !text-neutral-700 dark:!border-neutral-dark-300 dark:!bg-neutral-dark-200 dark:!text-neutral-dark-950",
    footerClassName: "bg-white dark:bg-neutral-dark-100 border-neutral-200 dark:border-neutral-500",
  },
  {
    key: "inprogress",
    label: "In Progress",
    icon: <Play className="h-4 w-4" />,
    accentClassName: "!border !border-blue-300 !bg-blue-50/80 dark:!border-blue-700 dark:!bg-[rgba(18,45,96,0.72)]",
    bodyClassName: "bg-blue-50/70 dark:bg-[rgba(13,28,59,0.82)]",
    headerClassName: "bg-blue-50/80 dark:bg-[rgba(18,45,96,0.78)] border-blue-200 dark:border-blue-500",
    iconClassName: "!text-blue-600 dark:!text-blue-200",
    countClassName: "!border-blue-200 !text-blue-700 dark:!border-blue-700 dark:!bg-[rgba(9,26,57,0.92)] dark:!text-blue-200",
    footerClassName: "bg-blue-50/80 dark:bg-[rgba(18,45,96,0.72)] border-blue-200 dark:border-blue-500",
  },
  {
    key: "pause",
    label: "Paused",
    icon: <Pause className="h-4 w-4" />,
    accentClassName: "!border !border-yellow-300 !bg-yellow-50/80 dark:!border-yellow-400 dark:!bg-[rgba(77,57,8,0.72)]",
    bodyClassName: "bg-yellow-50/70 dark:bg-[rgba(56,42,7,0.8)]",
    headerClassName: "bg-yellow-50/80 dark:bg-[rgba(77,57,8,0.78)] border-yellow-200 dark:border-yellow-500",
    iconClassName: "!text-yellow-700 dark:!text-yellow-200",
    countClassName: "!border-yellow-200 !text-yellow-700 dark:!border-yellow-700 dark:!bg-[rgba(43,32,7,0.9)] dark:!text-yellow-200",
    footerClassName: "bg-yellow-50/80 dark:bg-[rgba(77,57,8,0.72)] border-yellow-200 dark:border-yellow-500",
  },
  {
    key: "completed",
    label: "Completed",
    icon: <CheckCircle2 className="h-4 w-4" />,
    accentClassName: "!border !border-green-300 !bg-green-50/80 dark:!border-green-700 dark:!bg-[rgba(12,61,40,0.72)]",
    bodyClassName: "bg-green-50/70 dark:bg-[rgba(9,45,29,0.8)]",
    headerClassName: "bg-green-50/80 dark:bg-[rgba(12,61,40,0.78)] border-blue-200 dark:border-green-500",
    iconClassName: "!text-green-600 dark:!text-green-200",
    countClassName: "!border-green-200 !text-green-700 dark:!border-green-700 dark:!bg-[rgba(8,38,24,0.9)] dark:!text-green-200",
    footerClassName: "bg-green-50/80 dark:bg-[rgba(12,61,40,0.72)] border-green-200 dark:border-green-500",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    icon: <Ban className="h-4 w-4" />,
    accentClassName: "!border !border-red-300 !bg-red-50/80 dark:!border-red-700 dark:!bg-[rgba(91,22,28,0.72)]",
    bodyClassName: "bg-red-50/70 dark:bg-[rgba(68,18,23,0.8)]",
    headerClassName: "bg-red-50/80 dark:bg-[rgba(91,22,28,0.78)] border-red-200 dark:border-red-500",
    iconClassName: "!text-red-600 dark:!text-red-200",
    countClassName: "!border-red-200 !text-red-700 dark:!border-red-700 dark:!bg-[rgba(56,15,20,0.9)] dark:!text-red-200",
    footerClassName: "bg-red-50/80 dark:bg-[rgba(91,22,28,0.72)] border-red-200 dark:border-red-500",
  },
];

export const taskStatusBadgeStyles: Record<TaskStatus, string> = {
  todo: "inline-flex items-center rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-neutral-700 shadow-none dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-900",
  inprogress: "inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-blue-700 shadow-none dark:border-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  pause: "inline-flex items-center rounded-full border border-yellow-200 bg-yellow-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-yellow-700 shadow-none dark:border-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  completed: "inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-green-700 shadow-none dark:border-green-800 dark:bg-green-500/15 dark:text-green-300",
  cancelled: "inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-red-700 shadow-none dark:border-red-800 dark:bg-red-500/15 dark:text-red-300",
};

export const taskPriorityBadgeStyles: Record<TaskPriority, string> = {
  low: "inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-green-700 shadow-none dark:border-green-800 dark:bg-green-500/15 dark:text-green-300",
  medium: "inline-flex items-center rounded-full border border-yellow-200 bg-yellow-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-yellow-700 shadow-none dark:border-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  high: "inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-orange-700 shadow-none dark:border-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  urgent: "inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-red-700 shadow-none dark:border-red-800 dark:bg-red-500/15 dark:text-red-300",
};

export const taskProjectBadgeStyles: Record<string, string> = {
  CRM: "inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-blue-700 shadow-none dark:border-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  "E-Commerce": "inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-orange-700 shadow-none dark:border-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  "UI Upgrade": "inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-sky-700 shadow-none dark:border-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  Microservices: "inline-flex items-center rounded-full border border-yellow-200 bg-yellow-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-yellow-700 shadow-none dark:border-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  DevOps: "inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-indigo-700 shadow-none dark:border-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300",
  Backend: "inline-flex items-center rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-cyan-700 shadow-none dark:border-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300",
  Marketing: "inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-red-700 shadow-none dark:border-red-800 dark:bg-red-500/15 dark:text-red-300",
  QA: "inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-green-700 shadow-none dark:border-green-800 dark:bg-green-500/15 dark:text-green-300",
};

export const taskBoardCardSurfaceStyles: Record<TaskStatus, string> = {
  todo: "!border-neutral-200 !bg-white dark:!border-neutral-dark-300 dark:!bg-neutral-dark-100",
  inprogress: "!border-blue-200 !bg-white dark:!border-blue-700/60 dark:!bg-neutral-dark-100",
  pause: "!border-yellow-200 !bg-white dark:!border-yellow-700/60 dark:!bg-neutral-dark-100",
  completed: "!border-green-200 !bg-white dark:!border-green-700/60 dark:!bg-neutral-dark-100",
  cancelled: "!border-red-200 !bg-white dark:!border-red-700/60 dark:!bg-neutral-dark-100",
};

export const taskBoardCardAccentStyles: Record<TaskStatus, string> = {
  todo: "bg-neutral-400",
  inprogress: "bg-blue-500",
  pause: "bg-yellow-500",
  completed: "bg-green-500",
  cancelled: "bg-red-500",
};

export const taskStatusTransitions: Record<TaskStatus, TaskStatus[]> = {
  todo: ["inprogress", "cancelled"],
  inprogress: ["pause", "completed", "cancelled"],
  pause: ["inprogress", "cancelled"],
  completed: ["todo", "inprogress"],
  cancelled: ["todo", "inprogress"],
};

export function canTaskMoveToStatus(currentStatus: TaskStatus, nextStatus: TaskStatus) {
  return taskStatusTransitions[currentStatus].includes(nextStatus);
}

export interface TaskPermissionContext {
  currentUserId?: string | null;
  currentUserRole?: string | null;
  permissions?: string[] | null;
}

function hasPermission(permissions: string[] | null | undefined, permission: string) {
  return Boolean(permissions?.includes("*") || permissions?.includes(permission));
}

export function canAssignTasks({ permissions }: TaskPermissionContext) {
  return hasPermission(permissions, "task:assign") || hasPermission(permissions, "task:manage");
}

export function canReadAllTasks({ currentUserRole, permissions }: TaskPermissionContext) {
  return currentUserRole === "super_admin" || hasPermission(permissions, "task:read:all") || hasPermission(permissions, "task:manage");
}

export function canReadAssignedTasks({ currentUserRole, permissions }: TaskPermissionContext) {
  return currentUserRole === "super_admin" || hasPermission(permissions, "task:read:assigned") || hasPermission(permissions, "task:manage");
}

export function canCreateTasks({ currentUserRole, permissions }: TaskPermissionContext) {
  return (
    currentUserRole === "super_admin" ||
    hasPermission(permissions, "task:create") ||
    hasPermission(permissions, "task:manage")
  );
}

export function canDeleteTasks({ permissions }: TaskPermissionContext) {
  return hasPermission(permissions, "task:delete") || hasPermission(permissions, "task:manage");
}

export function canTrackTaskTime(task: Task, { currentUserId, currentUserRole, permissions }: TaskPermissionContext) {
  const isSuperAdmin = currentUserRole === "super_admin";
  if (isSuperAdmin || hasPermission(permissions, "*")) {
    return true;
  }

  if (hasPermission(permissions, "task:manage")) {
    return true;
  }

  const isOwnerOrAssignee = Boolean(
    currentUserId && (task.assignedToId === currentUserId || task.createdById === currentUserId),
  );

  return isOwnerOrAssignee && hasPermission(permissions, "task:track-time");
}

export function canEditTask(task: Task, { currentUserId, currentUserRole, permissions }: TaskPermissionContext) {
  if (currentUserRole === "super_admin" || hasPermission(permissions, "*")) {
    return true;
  }

  if (hasPermission(permissions, "task:update:all") || hasPermission(permissions, "task:manage")) {
    return true;
  }

  const isCreator = Boolean(currentUserId && task.createdById === currentUserId);
  return isCreator && hasPermission(permissions, "task:update:own");
}

export function canEditAssignedTaskFields(task: Task, { currentUserId, currentUserRole, permissions }: TaskPermissionContext) {
  if (canEditTask(task, { currentUserId, currentUserRole, permissions })) {
    return true;
  }

  const isAssignedUser = Boolean(currentUserId && task.assignedToId === currentUserId);
  return isAssignedUser && hasPermission(permissions, "task:update:assigned");
}

export function canChangeTaskStatus(task: Task, { currentUserId, currentUserRole, permissions }: TaskPermissionContext) {
  const isSuperAdmin = currentUserRole === "super_admin";
  if (isSuperAdmin || hasPermission(permissions, "*")) {
    return true;
  }

  if (hasPermission(permissions, "task:update:all") || hasPermission(permissions, "task:manage")) {
    return true;
  }

  const isAssignedUser = Boolean(currentUserId && task.assignedToId === currentUserId);
  const isCreator = Boolean(currentUserId && task.createdById === currentUserId);

  if (isAssignedUser && hasPermission(permissions, "task:update:assigned")) {
    return true;
  }

  return isCreator && hasPermission(permissions, "task:update:own");
}

export function canReopenTask(task: Task, { currentUserId, currentUserRole, permissions }: TaskPermissionContext) {
  // Reopen is only allowed from 'completed' or 'cancelled' status
  if (task.status !== "completed" && task.status !== "cancelled") {
    return false;
  }

  const isSuperAdmin = currentUserRole === "super_admin";
  if (isSuperAdmin || hasPermission(permissions, "*")) {
    return true;
  }

  if (hasPermission(permissions, "task:update:all") || hasPermission(permissions, "task:manage")) {
    return true;
  }

  const isCreator = Boolean(currentUserId && task.createdById === currentUserId);

  return isCreator && hasPermission(permissions, "task:update:own");
}

export function canCancelTask(task: Task, { currentUserId, currentUserRole, permissions }: TaskPermissionContext) {
  const isSuperAdmin = currentUserRole === "super_admin";
  if (isSuperAdmin || hasPermission(permissions, "*")) {
    return true;
  }

  if (hasPermission(permissions, "task:update:all") || hasPermission(permissions, "task:manage")) {
    return true;
  }

  const isCreator = Boolean(currentUserId && task.createdById === currentUserId);
  const isAssignedUser = Boolean(currentUserId && task.assignedToId === currentUserId);

  // Creator can always cancel their own tasks (regardless of assignment)
  if (isCreator && hasPermission(permissions, "task:update:own")) {
    return true;
  }

  // Assignee can also cancel if they have task:update:assigned permission
  return isAssignedUser && hasPermission(permissions, "task:update:assigned");
}

export function formatTaskStatus(status: TaskStatus) {
  return {
    todo: "To Do",
    inprogress: "In Progress",
    pause: "Paused",
    completed: "Completed",
    cancelled: "Cancelled",
  }[status];
}

export function formatTaskPriority(priority: TaskPriority) {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

export function getInitials(name?: string) {
  if (!name) return "NA";
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatReadableDate(value?: string) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatReadableDateTime(value?: string) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatTaskDuration(totalSeconds?: number) {
  if (totalSeconds == null || totalSeconds < 0) return "-";

  if (totalSeconds < 60) {
    return `${totalSeconds} sec`;
  }

  const totalMinutes = Math.floor(totalSeconds / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }

  const totalHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (totalHours < 24) {
    return minutes > 0 ? `${totalHours} hr ${minutes} min` : `${totalHours} hr`;
  }

  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return hours > 0 ? `${days} d ${hours} hr` : `${days} d`;
}

export function getTaskDescriptionPreview(description?: string, fallback = "No description provided") {
  if (!description) return fallback;
  return description.trim() || fallback;
}

export function createTaskColumns({
  onEdit,
  onDelete,
  canEdit,
  canDelete,
  onOpenDetails,
  pinTitleColumn = true,
}: {
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  canEdit?: (task: Task) => boolean;
  canDelete?: (task: Task) => boolean;
  onOpenDetails?: (task: Task) => void;
  pinTitleColumn?: boolean;
} = {}): CommonColumnConfig[] {
  return [
    {
      field: "title",
      headerName: "Task",
      visible: true,
      minWidth: 240,
      pinned: pinTitleColumn ? "left" : undefined,
      cellRenderer: ({ data }: { data: Task }) => (
        <div className="flex h-full min-w-0 items-center">
          <button
            type="button"
            className="block w-full min-w-0 text-left"
            onClick={(event) => {
              event.stopPropagation();
              onOpenDetails?.(data);
            }}
            title={data.title}
          >
            <span className="text-brand-600 hover:underline">
              {data.title}
            </span>
          </button>
        </div>
      ),
    },
    {
      field: "status",
      headerName: "Status",
      visible: true,
      minWidth: 130,
      cellRenderer: ({ value }: { value: TaskStatus }) => (
        <div className="flex h-full items-center">
          <span className={taskStatusBadgeStyles[value]}>{formatTaskStatus(value)}</span>
        </div>
      ),
    },
    {
      field: "priority",
      headerName: "Priority",
      visible: true,
      minWidth: 130,
      cellRenderer: ({ value }: { value: TaskPriority }) => (
        <div className="flex h-full items-center">
          <span className={taskPriorityBadgeStyles[value]}>{formatTaskPriority(value)}</span>
        </div>
      ),
    },
    {
      field: "assignedTo",
      headerName: "Assigned To",
      visible: true,
      minWidth: 148,
      cellRenderer: ({ data, value }: { data: Task; value?: string }) => (
        <div className="flex h-full items-center">
          {data.assignedToId ? (
            <Link
              to={`/profile?userId=${data.assignedToId}`}
              className="group text-left"
              title="Open assignee profile"
              onClick={(event) => event.stopPropagation()}
            >
              <span className="text-brand-600 dark:text-brand-400 hover:underline">
                {value || "Unassigned"}
              </span>
            </Link>
          ) : (
            <span className="text-brand-600 dark:text-brand-400">{value || "Unassigned"}</span>
          )}
        </div>
      ),
    },
    {
      field: "dueDate",
      headerName: "Due Date",
      visible: true,
      minWidth: 168,
      cellRenderer: ({ value }: { value?: string }) => (
        <div className="flex h-full items-center">
          <span>{formatReadableDate(value)}</span>
        </div>
      ),
    },
    {
      field: "estimatedTime",
      headerName: "Estimated Time",
      visible: true,
      minWidth: 120,
      cellRenderer: ({ value }: { value?: number }) => (
        <div className="flex h-full items-center">
          <span className="inline-flex items-center gap-2">
            <Clock3 className="h-4 w-4 opacity-70" />
            {value ? `${value}h` : "-"}
          </span>
        </div>
      ),
    },
    {
      field: "completedIn",
      headerName: "Completed In",
      visible: true,
      minWidth: 128,
      cellRenderer: ({ data, value }: { data: Task; value?: number }) => (
        <div className="flex h-full items-center">
          {data.status === "completed" && value ? (
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 opacity-70" />
              {formatTaskDuration(value)}
            </span>
          ) : (
            "-"
          )}
        </div>
      ),
    },
    {
      field: "projectId",
      headerName: "Project",
      visible: true,
      minWidth: 128,
      cellRenderer: ({ data }: { data: Task }) => (
        <div className="flex h-full items-center">
          {data.projectId ? (
            <Link
              to={`/projects/${data.projectId}`}
              className="text-brand-600 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {data.projectName || "-"}
            </Link>
          ) : (
            <span>
              {data.projectName || "-"}
            </span>
          )}
        </div>
      ),
    },
    {
      field: "createdByName",
      headerName: "Created By",
      visible: true,
      minWidth: 152,
      cellRenderer: ({ data }: { data: Task }) => (
        <div className="flex h-full items-center">
          {data.createdById ? (
            <Link
              to={`/profile?userId=${data.createdById}`}
              className="text-brand-600 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {data.createdByName || "System"}
            </Link>
          ) : (
            <span>
              {data.createdByName || "System"}
            </span>
          )}
        </div>
      ),
    },
    {
      field: "updatedAt",
      headerName: "Updated",
      visible: true,
      minWidth: 156,
      cellRenderer: ({ value }: { value?: string }) => (
        <div className="flex h-full items-center">
          <span className="">
            {formatReadableDateTime(value)}
          </span>
        </div>
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      visible: true,
      minWidth: 200,
      disableRowClick: true,
      cellRenderer: ({ data }: { data: Task }) => {
        const allowEdit = Boolean(onEdit && (!canEdit || canEdit(data)));
        const allowDelete = Boolean(onDelete && (!canDelete || canDelete(data)));

        if (!allowEdit && !allowDelete) return null;

        return (
          <div className="flex h-full items-center gap-2">
            {allowEdit ? (
              <button
                type="button"
                onClick={() => onEdit?.(data)}
                className="inline-flex items-center justify-center rounded-md p-1.5 text-primary-600 transition-colors hover:bg-primary-500/10 hover:text-primary-700 dark:text-primary-400 dark:hover:bg-primary-400/20 dark:hover:text-primary-300"
                title="Edit task"
                aria-label="Edit task"
              >
                <Pencil className="h-4 w-4 text-brand-500 " />
              </button>
            ) : null}
            {allowDelete ? (
              <button
                type="button"
                onClick={() => onDelete?.(data)}
                className="inline-flex items-center justify-center rounded-md p-1.5 text-error-600 transition-colors hover:bg-error-50 hover:text-error-700 dark:text-error-400 dark:hover:bg-error-900/20 dark:hover:text-error-300"
                title="Delete task"
                aria-label="Delete task"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        );
      },
    },
  ];
}
