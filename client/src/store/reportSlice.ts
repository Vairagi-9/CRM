import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ReportTab = "months" | "quarters" | "projects";

interface ReportState {
  activeTab: ReportTab;
  selectedTargetId: string;
  selectedMonthNumber: number | null;
  deletingTargetId: string | null;
  projectPage: number;
  projectPageSize: number;
  projectSearch: string;
  projectStatus: string;
  projectSortBy: string;
  projectSortOrder: "asc" | "desc";
  selectedProjectId: string | null;
}

const initialState: ReportState = {
  activeTab: "months",
  selectedTargetId: "",
  selectedMonthNumber: null,
  deletingTargetId: null,
  projectPage: 1,
  projectPageSize: 10,
  projectSearch: "",
  projectStatus: "",
  projectSortBy: "achievement_percent",
  projectSortOrder: "desc",
  selectedProjectId: null,
};

const reportSlice = createSlice({
  name: "reports",
  initialState,
  reducers: {
    setReportsActiveTab: (state, action: PayloadAction<ReportTab>) => {
      state.activeTab = action.payload;
    },
    setReportsSelectedTargetId: (state, action: PayloadAction<string>) => {
      state.selectedTargetId = action.payload;
    },
    setReportsSelectedMonthNumber: (state, action: PayloadAction<number | null>) => {
      state.selectedMonthNumber = action.payload;
    },
    setReportsDeletingTargetId: (state, action: PayloadAction<string | null>) => {
      state.deletingTargetId = action.payload;
    },
    setReportsProjectPage: (state, action: PayloadAction<number>) => {
      state.projectPage = action.payload;
    },
    setReportsProjectPageSize: (state, action: PayloadAction<number>) => {
      state.projectPageSize = action.payload;
    },
    setReportsProjectSearch: (state, action: PayloadAction<string>) => {
      state.projectSearch = action.payload;
    },
    setReportsProjectStatus: (state, action: PayloadAction<string>) => {
      state.projectStatus = action.payload;
    },
    setReportsProjectSortBy: (state, action: PayloadAction<string>) => {
      state.projectSortBy = action.payload;
    },
    setReportsProjectSortOrder: (state, action: PayloadAction<"asc" | "desc">) => {
      state.projectSortOrder = action.payload;
    },
    setReportsSelectedProjectId: (state, action: PayloadAction<string | null>) => {
      state.selectedProjectId = action.payload;
    },
    resetReportsState: () => initialState,
  },
});

export const {
  resetReportsState,
  setReportsActiveTab,
  setReportsProjectPage,
  setReportsProjectPageSize,
  setReportsProjectSearch,
  setReportsProjectStatus,
  setReportsProjectSortBy,
  setReportsProjectSortOrder,
  setReportsDeletingTargetId,
  setReportsSelectedMonthNumber,
  setReportsSelectedProjectId,
  setReportsSelectedTargetId,
} = reportSlice.actions;

export default reportSlice.reducer;
