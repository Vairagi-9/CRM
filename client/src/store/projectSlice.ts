import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit"
export interface Project {
  id: string;
  name: string;
  description: string;
  company_id: string;
  contacts_id: string[];
  stage_id: string;
  is_active: boolean;
  commissioning_date: string;
  assigned_to: string[];
  timeline: {
    start: string;
    end: string;
  };
  priority: string;
  created_at: string;
  created_by: string;
  updated_at: string | null;
  updated_by: string | null;
  files: string | null;
}

interface ProjectState {
  projects: Project[];
  selectedProject: Project | null;
}

const initialState: ProjectState = {
  projects: [],
  selectedProject: null,
};

const projectSlice = createSlice({
  name: "project",
  initialState,
  reducers: {
    setProjects: (state, action: PayloadAction<Project[]>) => {
      state.projects = action.payload;
    },

    addProject: (state, action: PayloadAction<Project>) => {
      state.projects.unshift(action.payload);
    },

    updateProject: (state, action: PayloadAction<Project>) => {
      const index = state.projects.findIndex(
        (p) => p.id === action.payload.id
      );
      if (index !== -1) {
        state.projects[index] = action.payload;
      }
    },

    deleteProject: (state, action: PayloadAction<string>) => {
      state.projects = state.projects.filter(
        (p) => p.id !== action.payload
      );
    },

    setSelectedProject: (state, action: PayloadAction<Project | null>) => {
      state.selectedProject = action.payload;
    },
  },
});

export const {
  setProjects,
  addProject,
  updateProject,
  deleteProject,
  setSelectedProject,
} = projectSlice.actions;

export default projectSlice.reducer;
