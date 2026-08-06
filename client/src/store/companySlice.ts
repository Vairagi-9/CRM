import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface CompanyFilters {
  state: string;
  has_projects: "" | "true" | "false";
  start_date: string;
  end_date: string;
  sortBy: "name" | "city" | "state" | "created_at" | "updated_at";
  sortOrder: "asc" | "desc";
}

interface CompanyPreferences {
  page: number;
  pageSize: number;
  search: string;
  view: "list" | "card";
  filters: CompanyFilters;
}

interface CompanyState extends CompanyPreferences {
  formOpen: boolean;
  editingCompanyId: string | null;
  deletingCompanyId: string | null;
  filterPanelOpen: boolean;
}

const COMPANY_PREFERENCES_STORAGE_KEY = "companyModulePreferences";

const initialFilters: CompanyFilters = {
  state: "",
  has_projects: "",
  start_date: "",
  end_date: "",
  sortBy: "created_at",
  sortOrder: "desc",
};

const getDefaultCompanyView = (): "list" | "card" => {
  if (typeof window === "undefined") return "list";
  return window.matchMedia("(max-width: 767px)").matches ? "card" : "list";
};

const defaultPreferences: CompanyPreferences = {
  page: 1,
  pageSize: 50,
  search: "",
  view: "list",
  filters: initialFilters,
};

const loadCompanyPreferences = (): CompanyPreferences => {
  try {
    const rawValue = localStorage.getItem(COMPANY_PREFERENCES_STORAGE_KEY);
    if (!rawValue) {
      return { ...defaultPreferences, view: getDefaultCompanyView() };
    }

    const parsed = JSON.parse(rawValue) as Partial<CompanyPreferences>;

    return {
      page: typeof parsed.page === "number" && parsed.page > 0 ? parsed.page : defaultPreferences.page,
      pageSize: typeof parsed.pageSize === "number" && parsed.pageSize > 0 ? parsed.pageSize : defaultPreferences.pageSize,
      search: typeof parsed.search === "string" ? parsed.search : defaultPreferences.search,
      view: parsed.view === "card" ? "card" : "list",
      filters: {
        state: typeof parsed.filters?.state === "string" ? parsed.filters.state : initialFilters.state,
        has_projects:
          parsed.filters?.has_projects === "true" || parsed.filters?.has_projects === "false"
            ? parsed.filters.has_projects
            : initialFilters.has_projects,
        start_date: typeof parsed.filters?.start_date === "string" ? parsed.filters.start_date : initialFilters.start_date,
        end_date: typeof parsed.filters?.end_date === "string" ? parsed.filters.end_date : initialFilters.end_date,
        sortBy:
          parsed.filters?.sortBy === "name" ||
          parsed.filters?.sortBy === "city" ||
          parsed.filters?.sortBy === "state" ||
          parsed.filters?.sortBy === "updated_at"
            ? parsed.filters.sortBy
            : initialFilters.sortBy,
        sortOrder: parsed.filters?.sortOrder === "asc" ? "asc" : initialFilters.sortOrder,
      },
    };
  } catch {
    return { ...defaultPreferences, view: getDefaultCompanyView() };
  }
};

const persistCompanyPreferences = (state: CompanyState) => {
  const payload: CompanyPreferences = {
    page: state.page,
    pageSize: state.pageSize,
    search: state.search,
    view: state.view,
    filters: state.filters,
  };

  localStorage.setItem(COMPANY_PREFERENCES_STORAGE_KEY, JSON.stringify(payload));
};

const persistedPreferences = loadCompanyPreferences();

const initialState: CompanyState = {
  ...persistedPreferences,
  formOpen: false,
  editingCompanyId: null,
  deletingCompanyId: null,
  filterPanelOpen: false,
};

const companySlice = createSlice({
  name: "company",
  initialState,
  reducers: {
    setCompanyPage: (state, action: PayloadAction<number>) => {
      state.page = action.payload;
      persistCompanyPreferences(state);
    },
    setCompanyPageSize: (state, action: PayloadAction<number>) => {
      state.pageSize = action.payload;
      persistCompanyPreferences(state);
    },
    setCompanySearch: (state, action: PayloadAction<string>) => {
      state.search = action.payload;
      persistCompanyPreferences(state);
    },
    setCompanyView: (state, action: PayloadAction<"list" | "card">) => {
      state.view = action.payload;
      persistCompanyPreferences(state);
    },
    setCompanyFilters: (state, action: PayloadAction<CompanyFilters>) => {
      state.filters = action.payload;
      persistCompanyPreferences(state);
    },
    resetCompanyFilters: (state) => {
      state.filters = initialFilters;
      state.page = 1;
      persistCompanyPreferences(state);
    },
    openCompanyCreate: (state) => {
      state.formOpen = true;
      state.editingCompanyId = null;
    },
    openCompanyEdit: (state, action: PayloadAction<string>) => {
      state.formOpen = true;
      state.editingCompanyId = action.payload;
    },
    closeCompanyForm: (state) => {
      state.formOpen = false;
      state.editingCompanyId = null;
    },
    requestCompanyDelete: (state, action: PayloadAction<string>) => {
      state.deletingCompanyId = action.payload;
    },
    clearCompanyDelete: (state) => {
      state.deletingCompanyId = null;
    },
    openCompanyFilterPanel: (state) => {
      state.filterPanelOpen = true;
    },
    closeCompanyFilterPanel: (state) => {
      state.filterPanelOpen = false;
    },
  },
});

export const {
  clearCompanyDelete,
  closeCompanyFilterPanel,
  closeCompanyForm,
  openCompanyCreate,
  openCompanyEdit,
  openCompanyFilterPanel,
  requestCompanyDelete,
  resetCompanyFilters,
  setCompanyFilters,
  setCompanyPage,
  setCompanyPageSize,
  setCompanySearch,
  setCompanyView,
} = companySlice.actions;

export default companySlice.reducer;
