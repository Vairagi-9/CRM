import { useMutation, useQuery, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { type Task, type TaskPriority, type TaskStatistics, type TaskStatus } from "@/store/taskSlice";
import { useAppSelector } from "@/store/hooks";
import { formatErrorForToast } from "@/utils/errorFormatter";
import appToast from "@/components/common/toast";
import { canReadAllTasks, canReadAssignedTasks } from "@/pages/tasks/taskUiShared";
import { api } from "../api";
import { taskEndpoints } from "../endpoints";

export interface TaskListFilters {
  search?: string;
  status?: TaskStatus | "all";
  priority?: TaskPriority;
  projectId?: string;
  projectQuery?: string;
  assignedTo?: string;
  assignedToQuery?: string;
  createdBy?: string;
  createdByQuery?: string;
  mineOnly?: boolean;
  dueDateFrom?: string;
  dueDateTo?: string;
  startDateFrom?: string;
  startDateTo?: string;
  endDateFrom?: string;
  endDateTo?: string;
  createdAtFrom?: string;
  createdAtTo?: string;
  updatedAtFrom?: string;
  updatedAtTo?: string;
  sortBy?: "created_at" | "updated_at" | "due_date" | "title" | "status" | "priority";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
  columns?: string[];
}

export interface ApiTaskStageChange {
  from?: TaskStatus | null;
  to?: TaskStatus | null;
  changedAt?: string | null;
  changedBy?: string | null;
  reason?: string;
}

interface ApiTaskStatistics {
  total: number;
  overdue: number;
  completedToday: number;
  averageCompletionTime?: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
}

export interface ApiTask {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to?: string | null;
  contact_ids?: string[] | null;
  project_id?: string | null;
  due_date?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  estimated_time?: number | null;
  total_time?: number | null;
  completed_in?: number | null;
  change_in_stages?: ApiTaskStageChange[] | null;
  files?: string[] | null;
  assignee_name?: string | null;
  assignee_email?: string | null;
  assignee_avatar_url?: string | null;
  created_by?: string | null;
  creator_name?: string | null;
  creator_email?: string | null;
  project_name?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface TaskListResponse {
  success: boolean;
  data: ApiTask[];
  message?: string;
  meta?: {
    pagination?: { page: number; limit: number; total: number; totalPages: number };
    countsByStatus?: Record<string, number>;
    requestId?: string;
  };
}

export interface TaskDetailsResponse {
  success: boolean;
  data: ApiTask;
  message?: string;
  meta?: { requestId?: string };
}

export interface TaskHistoryResponse {
  success: boolean;
  data: {
    taskId: string;
    title: string;
    currentStatus: TaskStatus;
    history: ApiTaskStageChange[];
  };
  message?: string;
  meta?: { requestId?: string };
}

export interface TaskStatisticsResponse {
  success: boolean;
  data: ApiTaskStatistics;
  message?: string;
  meta?: { requestId?: string };
}

export interface DeleteTaskResponse {
  success: boolean;
  data: { deleted: number; deletedIds: string[]; failed: { id: string; reason: string }[] };
  message?: string;
  meta?: { requestId?: string };
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigned_to?: string | null;
  contact_ids?: string[] | null;
  project_id?: string | null;
  due_date?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  estimated_time?: number | null;
  files?: string[] | null;
}

export interface CreateTasksForContactsInput {
  task: CreateTaskInput;
  contacts: Array<{
    id: string;
    name: string;
    description?: string;
  }>;
}

const TASK_CONTACT_LINKS_STORAGE_KEY = "taskContactLinks";

type StoredTaskContactLink = {
  contactId: string;
  contactName: string;
  contactType: "organization" | "orgnization" | "my_contact";
};

const buildContactTaskTitle = (baseTitle: string, contactName: string) => {
  const normalizedTitle = baseTitle.trim();
  const normalizedContactName = contactName.trim();

  if (!normalizedContactName) return normalizedTitle || "Follow up with contact";
  if (!normalizedTitle) return normalizedContactName;
  if (normalizedTitle.toLowerCase().includes(normalizedContactName.toLowerCase())) return normalizedTitle;

  return `${normalizedTitle} - ${normalizedContactName}`;
};

const readTaskContactLinks = (): Record<string, StoredTaskContactLink> => {
  if (typeof window === "undefined") return {};

  try {
    const rawValue = window.localStorage.getItem(TASK_CONTACT_LINKS_STORAGE_KEY);
    if (!rawValue) return {};
    const parsed = JSON.parse(rawValue);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, StoredTaskContactLink>) : {};
  } catch {
    return {};
  }
};

const writeTaskContactLinks = (value: Record<string, StoredTaskContactLink>) => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(TASK_CONTACT_LINKS_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Ignore storage failures; task creation should still succeed.
  }
};

const storeTaskContactLink = (taskId: string, link: StoredTaskContactLink) => {
  if (!taskId.trim() || !link.contactId.trim()) return;
  const existingLinks = readTaskContactLinks();
  existingLinks[taskId] = link;
  writeTaskContactLinks(existingLinks);
};

export const getStoredTaskContactLink = (taskId: string | null | undefined): StoredTaskContactLink | null => {
  if (!taskId) return null;
  const links = readTaskContactLinks();
  return links[taskId] ?? null;
};

export interface UpdateTaskInput extends Partial<CreateTaskInput> {
  id: string;
}

export interface UpdateTaskStatusInput {
  id: string;
  status: TaskStatus;
  reopen_reason?: string;
}

export interface AssignTaskInput {
  id: string;
  assigned_to: string;
}

export interface TrackTaskTimeInput {
  id: string;
  timeSpent: number;
}

export interface BulkUpdateTasksInput {
  taskIds: string[];
  status?: TaskStatus;
  priority?: TaskPriority;
  assigned_to?: string;
  project_id?: string;
  due_date?: string;
}

export interface TaskAssignee {
  id: string;
  full_name: string;
  email: string;
}

export function mapApiTaskToTask(apiTask: ApiTask): Task {
  const stageChanges = apiTask.change_in_stages ?? [];
  return {
    id: apiTask.id,
    title: apiTask.title,
    description: apiTask.description ?? "",
    files: apiTask.files ?? [],
    status: apiTask.status,
    priority: apiTask.priority,
    assignedToId: apiTask.assigned_to ?? undefined,
    // UI wants a human-friendly label here; fall back to id if name is missing.
    assignedTo: apiTask.assignee_name ?? apiTask.assigned_to ?? undefined,
    assigneeName: apiTask.assignee_name ?? undefined,
    assigneeEmail: apiTask.assignee_email ?? undefined,
    assigneeAvatarUrl: apiTask.assignee_avatar_url ?? undefined,
    createdById: apiTask.created_by ?? undefined,
    createdByName: apiTask.creator_name ?? apiTask.created_by ?? undefined,
    creatorEmail: apiTask.creator_email ?? undefined,
    contactIds: apiTask.contact_ids?.filter(Boolean) ?? undefined,
    projectId: apiTask.project_id ?? undefined,
    projectName: apiTask.project_name ?? undefined,
    dueDate: apiTask.due_date ?? undefined,
    startDate: apiTask.start_date ?? undefined,
    endDate: apiTask.end_date ?? undefined,
    estimatedTime: apiTask.estimated_time ?? undefined,
    totalTime: apiTask.total_time ?? undefined,
    completedIn: apiTask.completed_in ?? undefined,
    statusHistory: stageChanges
      .filter((entry) => Boolean(entry.to) && Boolean(entry.changedAt))
      .map((entry) => ({
        status: entry.to as TaskStatus,
        changedAt: entry.changedAt as string,
        changedBy: entry.changedBy ?? undefined,
      })),
    createdAt: apiTask.created_at,
    updatedAt: apiTask.updated_at ?? undefined,
  };
}

function mapStageChanges(stageChanges: ApiTaskStageChange[]) {
  return stageChanges
    .filter((entry) => Boolean(entry.to) && Boolean(entry.changedAt))
    .map((entry) => ({
      status: entry.to as TaskStatus,
      changedAt: entry.changedAt as string,
      changedBy: entry.changedBy ?? undefined,
      reason: entry.reason ?? undefined,
    }));
}

function getTaskListParams(filters: TaskListFilters) {
  const params: Record<string, string | number | string[]> = {};

  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.status && filters.status !== "all") params.status = filters.status;
  if (filters.priority) params.priority = filters.priority;
  if (filters.projectId) params.project_id = filters.projectId;
  if (filters.projectQuery?.trim()) params.project_query = filters.projectQuery.trim();
  if (filters.assignedTo) params.assigned_to = filters.assignedTo;
  if (filters.assignedToQuery?.trim()) params.assigned_to_query = filters.assignedToQuery.trim();
  if (filters.createdBy) params.created_by = filters.createdBy;
  if (filters.createdByQuery?.trim()) params.created_by_query = filters.createdByQuery.trim();
  if (filters.dueDateFrom) params.due_date_from = filters.dueDateFrom;
  if (filters.dueDateTo) params.due_date_to = filters.dueDateTo;
  if (filters.startDateFrom) params.start_date_from = filters.startDateFrom;
  if (filters.startDateTo) params.start_date_to = filters.startDateTo;
  if (filters.endDateFrom) params.end_date_from = filters.endDateFrom;
  if (filters.endDateTo) params.end_date_to = filters.endDateTo;
  if (filters.createdAtFrom) params.created_at_from = filters.createdAtFrom;
  if (filters.createdAtTo) params.created_at_to = filters.createdAtTo;
  if (filters.updatedAtFrom) params.updated_at_from = filters.updatedAtFrom;
  if (filters.updatedAtTo) params.updated_at_to = filters.updatedAtTo;
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.sortOrder) params.sortOrder = filters.sortOrder;
  if (filters.page) params.page = filters.page;
  if (filters.pageSize) params.limit = filters.pageSize;
  if (filters.columns?.length) params.columns = filters.columns;

  return params;
}

function showFormattedError(error: unknown) {
  const { mainMessage, parameterMessages } = formatErrorForToast(error);
  appToast.error(mainMessage);

  if (parameterMessages.length > 0) {
    setTimeout(() => {
      parameterMessages.forEach((message) => {
        appToast.error(message);
      });
    }, 100);
  }
}

function getTaskDetailsQueryKey(currentUserId: string, taskId: string | null | undefined) {
  return ["tasks", "details", currentUserId, taskId] as const;
}

export const useGetTaskListQuery = (filters: TaskListFilters = {}) => {
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "anonymous");
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? "");
  const permissions = useAppSelector((state) => state.auth.permissions);
  const permissionContext = { currentUserId, currentUserRole, permissions };
  const allowReadAllTasks = canReadAllTasks(permissionContext);
  const allowReadAssignedTasks = canReadAssignedTasks(permissionContext);
  const readScope = allowReadAllTasks ? "all" : allowReadAssignedTasks ? "assigned" : "none";
  const filterKey = JSON.stringify(filters);

  return useQuery({
    queryKey: ["tasks", "list", currentUserId, readScope, filterKey],
    placeholderData: (previousData) => previousData,
    queryFn: async () => {
      const endpoint =
        filters.mineOnly || (!allowReadAllTasks && allowReadAssignedTasks)
          ? taskEndpoints.GET_MY_TASKS
          : taskEndpoints.GET_TASK_LIST;
      const { data } = await api.get<TaskListResponse>(
        endpoint,
        {
        params: getTaskListParams(filters),
        },
      );
      return {
        tasks: data.data.map(mapApiTaskToTask),
        pagination: data.meta?.pagination
          ? {
              page: data.meta.pagination.page,
              pageSize: data.meta.pagination.limit,
              total: data.meta.pagination.total,
              totalPages: data.meta.pagination.totalPages,
            }
          : undefined,
        countsByStatus: data.meta?.countsByStatus,
      };
    },
    enabled: allowReadAllTasks || allowReadAssignedTasks,
    staleTime: 30_000,
  });
};

export const useGetTaskKanbanInfiniteQuery = (filters: TaskListFilters = {}) => {
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "anonymous");
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? "");
  const permissions = useAppSelector((state) => state.auth.permissions);
  const permissionContext = { currentUserId, currentUserRole, permissions };
  const allowReadAllTasks = canReadAllTasks(permissionContext);
  const allowReadAssignedTasks = canReadAssignedTasks(permissionContext);
  const readScope = allowReadAllTasks ? "all" : allowReadAssignedTasks ? "assigned" : "none";
  
  // Make sure we ignore 'page' from filters since infinite query handles it
  const { page, ...baseFilters } = filters;
  const filterKey = JSON.stringify(baseFilters);

  return useInfiniteQuery({
      queryKey: ["tasks", "kanban", currentUserId, readScope, filterKey],
      initialPageParam: 1,
      queryFn: async ({ pageParam = 1 }) => {
        const endpoint =
          filters.mineOnly || (!allowReadAllTasks && allowReadAssignedTasks)
            ? taskEndpoints.GET_MY_TASKS
            : taskEndpoints.GET_TASK_LIST;
        const { data } = await api.get<TaskListResponse>(
          endpoint,
          {
            params: getTaskListParams({ ...baseFilters, page: pageParam }),
          },
        );
        return {
          tasks: data.data.map(mapApiTaskToTask),
          pagination: data.meta?.pagination,
          countsByStatus: data.meta?.countsByStatus,
        };
      },
      getNextPageParam: (lastPage) => {
        if (!lastPage.pagination) return undefined;
        if (lastPage.pagination.page < lastPage.pagination.totalPages) {
          return lastPage.pagination.page + 1;
        }
        return undefined;
      },
      enabled: allowReadAllTasks || allowReadAssignedTasks,
      staleTime: 30_000,
    });
};

export const useGetTaskDetailsQuery = (id: string | null | undefined) => {
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "anonymous");

  return useQuery({
    queryKey: getTaskDetailsQueryKey(currentUserId, id),
    queryFn: async () => {
      if (!id) throw new Error("Task ID is required");
      const { data } = await api.get<TaskDetailsResponse>(taskEndpoints.GET_TASK_BY_ID(id));
      return mapApiTaskToTask(data.data);
    },
    enabled: !!id,
    staleTime: 0,
    refetchOnMount: "always",
  });
};

export const useGetTaskHistoryQuery = (id: string | null | undefined) => {
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "anonymous");

  return useQuery({
    queryKey: ["tasks", "history", currentUserId, id],
    queryFn: async () => {
      if (!id) throw new Error("Task ID is required");
      const { data } = await api.get<TaskHistoryResponse>(taskEndpoints.GET_TASK_HISTORY(id));
      return mapStageChanges(data.data.history ?? []);
    },
    enabled: !!id,
    staleTime: 0,
    refetchOnMount: "always",
  });
};

export const useGetTaskStatisticsQuery = () => {
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "anonymous");
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? "");
  const permissions = useAppSelector((state) => state.auth.permissions);
  const permissionContext = { currentUserId, currentUserRole, permissions };
  const allowReadAllTasks = canReadAllTasks(permissionContext);
  const allowReadAssignedTasks = canReadAssignedTasks(permissionContext);

  return useQuery({
    queryKey: ["tasks", "statistics", currentUserId, allowReadAllTasks ? "all" : allowReadAssignedTasks ? "assigned" : "none"],
    queryFn: async () => {
      const { data } = await api.get<TaskStatisticsResponse>(taskEndpoints.GET_STATISTICS);
      return data.data as TaskStatistics;
    },
    enabled: allowReadAllTasks || allowReadAssignedTasks,
    staleTime: 30_000,
  });
};

export const useCreateTaskMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateTaskInput) => {
      const { data } = await api.post<TaskDetailsResponse>(taskEndpoints.CREATE_TASK, input);
      return data;
    },
    onSuccess: (data) => {
      appToast.success(data.message || "Task created successfully");
      queryClient.invalidateQueries({ queryKey: ["tasks", "list"] });
    },
    onError: showFormattedError,
  });
};

export const useCreateTasksForContactsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ task, contacts }: CreateTasksForContactsInput) => {
      const normalizedContacts = Array.from(
        new Map(
          contacts
            .filter(
              (contact): contact is { id: string; name: string; description?: string } =>
                typeof contact?.id === "string" &&
                contact.id.trim().length > 0 &&
                typeof contact?.name === "string",
            )
            .map((contact) => [
              contact.id.trim(), 
              { 
                id: contact.id.trim(), 
                name: contact.name.trim(),
                description: contact.description,
              }
            ]),
        ).values(),
      ).slice(0, 50);

      if (normalizedContacts.length === 0) {
        throw new Error("Select at least one contact to create a task");
      }

      const createdTasks: ApiTask[] = [];

      for (const contact of normalizedContacts) {
        // Use contact-specific description if provided, otherwise use base task description
        const taskDescription = contact.description || task.description || "";

        const { data } = await api.post<TaskDetailsResponse>(taskEndpoints.CREATE_TASK, {
          ...task,
          title: buildContactTaskTitle(task.title, contact.name),
          description: taskDescription,
          contact_ids: [contact.id],
        });
        if (data.data?.id) {
          storeTaskContactLink(data.data.id, {
            contactId: contact.id,
            contactName: contact.name || "Contact",
            contactType: "orgnization",
          });
        }
        createdTasks.push(data.data);
      }

      return { createdTasks, count: createdTasks.length };
    },
    onSuccess: ({ count }) => {
      appToast.success(count > 1 ? `${count} tasks created successfully` : "Task created successfully");
      queryClient.invalidateQueries({ queryKey: ["tasks", "list"] });
    },
    onError: showFormattedError,
  });
};

export const useUpdateTaskMutation = () => {
  const queryClient = useQueryClient();
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "anonymous");

  return useMutation({
    mutationFn: async ({ id, ...input }: UpdateTaskInput) => {
      const { data } = await api.patch<TaskDetailsResponse>(taskEndpoints.UPDATE_TASK(id), input);
      return data;
    },
    onSuccess: (data, variables) => {
      appToast.success(data.message || "Task updated successfully");
      queryClient.invalidateQueries({ queryKey: ["tasks", "list"] });
      queryClient.invalidateQueries({ queryKey: getTaskDetailsQueryKey(currentUserId, variables.id) });
    },
    onError: showFormattedError,
  });
};

export const useUpdateTaskStatusMutation = () => {
  const queryClient = useQueryClient();
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "anonymous");

  return useMutation({
    mutationFn: async ({ id, status, reopen_reason }: UpdateTaskStatusInput) => {
      const { data } = await api.patch<TaskDetailsResponse>(taskEndpoints.UPDATE_TASK_STATUS(id), { status, reopen_reason });
      return data;
    },
    onMutate: async ({ id, status }) => {
      // Optimistic update so drag-and-drop feels instant.
      await queryClient.cancelQueries({ queryKey: ["tasks", "list"] });
      await queryClient.cancelQueries({ queryKey: getTaskDetailsQueryKey(currentUserId, id) });

      const previous = queryClient.getQueriesData<{ tasks: Task[]; pagination?: unknown }>({ queryKey: ["tasks", "list"] });
      const previousDetails = queryClient.getQueryData<Task>(getTaskDetailsQueryKey(currentUserId, id));

      previous.forEach(([key, value]) => {
        if (!value) return;
        queryClient.setQueryData(key, {
          ...value,
          tasks: value.tasks.map((task) =>
            task.id === id
              ? {
                  ...task,
                  status,
                  updatedAt: new Date().toISOString(),
                }
              : task,
          ),
        });
      });

      if (previousDetails) {
        queryClient.setQueryData<Task>(getTaskDetailsQueryKey(currentUserId, id), {
          ...previousDetails,
          status,
          updatedAt: new Date().toISOString(),
        });
      }

      return { previous, previousDetails };
    },
    onSuccess: (data, variables) => {
      const updatedTask = mapApiTaskToTask(data.data);

      queryClient.setQueryData<Task>(getTaskDetailsQueryKey(currentUserId, variables.id), updatedTask);
      queryClient.setQueriesData<{ tasks: Task[]; pagination?: unknown }>({ queryKey: ["tasks", "list"] }, (existing) => {
        if (!existing) return existing;

        return {
          ...existing,
          tasks: existing.tasks.map((task) => (task.id === updatedTask.id ? { ...task, ...updatedTask } : task)),
        };
      });

      appToast.success(data.message || "Task status updated successfully");
      queryClient.invalidateQueries({ queryKey: ["tasks", "list"] });
      queryClient.invalidateQueries({ queryKey: ["tasks", "kanban"] });
      queryClient.invalidateQueries({ queryKey: ["tasks", "statistics"] });
      queryClient.invalidateQueries({ queryKey: getTaskDetailsQueryKey(currentUserId, variables.id) });
    },
    onError: (error, vars, context) => {
      if (context?.previous) {
        context.previous.forEach(([key, value]) => queryClient.setQueryData(key, value));
      }
      if (context?.previousDetails) {
        queryClient.setQueryData(getTaskDetailsQueryKey(currentUserId, vars.id), context.previousDetails);
      }
      showFormattedError(error);
    },
  });
};

export const useGetTaskAssigneesQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["tasks", "assignees"],
    enabled,
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: TaskAssignee[] }>(
        taskEndpoints.GET_ASSIGNABLE_USERS
      );
      return data.data;
    },
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
};

export const useTrackTaskTimeMutation = () => {
  const queryClient = useQueryClient();
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "anonymous");

  return useMutation({
    mutationFn: async ({ id, timeSpent }: TrackTaskTimeInput) => {
      const { data } = await api.post<TaskDetailsResponse>(taskEndpoints.TRACK_TIME(id), { timeSpent });
      return data;
    },
    onSuccess: (data, variables) => {
      const updatedTask = mapApiTaskToTask(data.data);

      queryClient.setQueryData<Task>(getTaskDetailsQueryKey(currentUserId, variables.id), updatedTask);
      queryClient.setQueriesData<{ tasks: Task[]; pagination?: unknown }>({ queryKey: ["tasks", "list"] }, (existing) => {
        if (!existing) return existing;

        return {
          ...existing,
          tasks: existing.tasks.map((task) => (task.id === updatedTask.id ? { ...task, ...updatedTask } : task)),
        };
      });

      appToast.success(data.message || "Time tracked successfully");
      queryClient.invalidateQueries({ queryKey: ["tasks", "list"] });
      queryClient.invalidateQueries({ queryKey: getTaskDetailsQueryKey(currentUserId, variables.id) });
    },
    onError: showFormattedError,
  });
};

export const useAssignTaskMutation = () => {
  const queryClient = useQueryClient();
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "anonymous");

  return useMutation({
    mutationFn: async ({ id, assigned_to }: AssignTaskInput) => {
      const { data } = await api.post<TaskDetailsResponse>(taskEndpoints.ASSIGN_TASK(id), { assigned_to });
      return data;
    },
    onSuccess: (data, variables) => {
      const updatedTask = mapApiTaskToTask(data.data);
      queryClient.setQueryData<Task>(getTaskDetailsQueryKey(currentUserId, variables.id), updatedTask);
      queryClient.invalidateQueries({ queryKey: ["tasks", "list"] });
      queryClient.invalidateQueries({ queryKey: getTaskDetailsQueryKey(currentUserId, variables.id) });
      appToast.success(data.message || "Task assigned successfully");
    },
    onError: showFormattedError,
  });
};

export const useBulkUpdateTasksMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: BulkUpdateTasksInput) => {
      const { data } = await api.post<{ success: boolean; data: { updated: number; failed: { id: string; reason: string }[] }; message?: string }>(
        taskEndpoints.BULK_UPDATE_TASKS,
        input,
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", "list"] });
      queryClient.invalidateQueries({ queryKey: ["tasks", "statistics"] });
      appToast.success(data.message || "Tasks updated successfully");
    },
    onError: showFormattedError,
  });
};

export const useGetContactByIdForTaskQuery = (contactId: string | null | undefined) => {
  return useQuery({
    queryKey: ["contacts", "task-link", contactId],
    queryFn: async () => {
      if (!contactId) throw new Error("Contact ID is required");
      const { data } = await api.get<{ success: boolean; data: { id: string; name?: string; contact_type?: string } }>(
        `/contacts/${contactId}`,
      );
      return data.data;
    },
    enabled: !!contactId,
    staleTime: 60_000,
    retry: false,
  });
};

export const useDeleteTaskMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: string | string[]) => {
      const taskIds = Array.isArray(input) ? input : [input];
      const { data } = await api.delete<DeleteTaskResponse>(taskEndpoints.BULK_DELETE_TASKS, {
        data: { taskIds },
      });
      return { response: data, taskIds };
    },
    onSuccess: ({ response, taskIds }) => {
      appToast.success(
        response.message || (taskIds.length > 1 ? "Tasks deleted successfully" : "Task deleted successfully"),
      );
      queryClient.invalidateQueries({ queryKey: ["tasks", "list"] });
      queryClient.invalidateQueries({ queryKey: ["tasks", "statistics"] });
    },
    onError: showFormattedError,
  });
};
