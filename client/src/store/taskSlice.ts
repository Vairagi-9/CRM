import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type TaskStatus = "todo" | "inprogress" | "pause" | "completed" | "cancelled";

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface TaskStatusHistory {
  status: TaskStatus;
  changedAt: string;
  changedBy?: string;
  reason?: string;
}

export interface TaskStatistics {
  total: number;
  overdue: number;
  completedToday: number;
  averageCompletionTime?: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  files?: string[];
  status: TaskStatus;
  priority: TaskPriority;
  assignedToId?: string;
  assignedTo?: string;
  assigneeName?: string;
  assigneeEmail?: string;
  assigneeAvatarUrl?: string;
  createdById?: string;
  createdByName?: string;
  creatorEmail?: string;
  contactIds?: string[];
  projectId?: string;
  projectName?: string;
  dueDate?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  estimatedTime?: number;
  totalTime?: number;
  completedIn?: number;
  statusHistory?: TaskStatusHistory[];
  createdAt: string;
  updatedAt?: string;
}

interface TaskModulePreferences {
  view: "list" | "board";
  activeFilter: "all" | TaskStatus;
  search: string;
  commonFilters: Record<string, string>;
  selectedProjectId: string;
  selectedAssigneeId: string;
  selectedCreatedById: string;
  mineOnly: boolean;
  page: number;
  pageSize: number;
}

interface TaskState extends TaskModulePreferences {
  createOpen: boolean;
  editingTaskId: string | null;
}

const getStoredView = (): "list" | "board" => {
  if (typeof window === "undefined") return "board";
  try {
    const stored = window.localStorage.getItem("taskView");
    if (stored === "list" || stored === "board") return stored;
  } catch (e) {
    // Ignore access errors
  }
  return "board";
};

const defaultTaskPreferences: TaskModulePreferences = {
  view: getStoredView(),
  activeFilter: "all",
  search: "",
  commonFilters: {},
  selectedProjectId: "",
  selectedAssigneeId: "",
  selectedCreatedById: "",
  mineOnly: true,
  page: 1,
  pageSize: 50,
};

const initialState: TaskState = {
  ...defaultTaskPreferences,
  createOpen: false,
  editingTaskId: null,
};

const taskSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
    setTaskView: (state, action: PayloadAction<"list" | "board">) => {
      state.view = action.payload;
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem("taskView", action.payload);
        } catch (e) {
          // Ignore write errors
        }
      }
    },
    setTaskFilter: (state, action: PayloadAction<"all" | TaskStatus>) => {
      state.activeFilter = action.payload;
    },
    setSearch: (state, action: PayloadAction<string>) => {
      state.search = action.payload;
    },
    setTaskCommonFilters: (state, action: PayloadAction<Record<string, string>>) => {
      state.commonFilters = action.payload;
    },
    setTaskProjectFilter: (state, action: PayloadAction<string>) => {
      state.selectedProjectId = action.payload;
    },
    setTaskAssigneeFilter: (state, action: PayloadAction<string>) => {
      state.selectedAssigneeId = action.payload;
    },
    setTaskCreatedByFilter: (state, action: PayloadAction<string>) => {
      state.selectedCreatedById = action.payload;
    },
    setTaskMineOnly: (state, action: PayloadAction<boolean>) => {
      state.mineOnly = action.payload;
    },
    setTaskPage: (state, action: PayloadAction<number>) => {
      state.page = action.payload;
    },
    setTaskPageSize: (state, action: PayloadAction<number>) => {
      state.pageSize = action.payload;
    },
    resetTaskModuleFilters: (state) => {
      state.activeFilter = "all";
      state.search = "";
      state.commonFilters = {};
      state.selectedProjectId = "";
      state.selectedAssigneeId = "";
      state.selectedCreatedById = "";
      state.mineOnly = true;
      state.page = 1;
    },
    openTaskCreate: (state) => {
      state.createOpen = true;
    },
    closeTaskCreate: (state) => {
      state.createOpen = false;
      state.editingTaskId = null;
    },
    openTaskEdit: (state, action: PayloadAction<string>) => {
      state.editingTaskId = action.payload;
      state.createOpen = true;
    },
  },
});

export const {
  closeTaskCreate,
  openTaskCreate,
  openTaskEdit,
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
} = taskSlice.actions;

export default taskSlice.reducer;
