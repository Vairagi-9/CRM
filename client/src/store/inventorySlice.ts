import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { InventoryItem } from "@/services/operations/inventoryAPI";

export interface InventoryFilters {
  category: string;
  search: string;
  status: string;
  priceRange: [number, number];
}

export interface InventoryState {
  items: InventoryItem[];
  selectedItems: string[];
  filters: InventoryFilters;
  viewMode: "cards" | "list";
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

function getInitialViewMode(): "cards" | "list" {
  if (typeof window === "undefined") return "list";
  return window.localStorage.getItem("inventory-view-preference") === "list" ? "list" : "cards";
}

const initialState: InventoryState = {
  items: [],
  selectedItems: [],
  filters: {
    category: "all",
    search: "",
    status: "all",
    priceRange: [0, 100000],
  },
  viewMode: getInitialViewMode(),
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
  },
};

const inventorySlice = createSlice({
  name: "inventory",
  initialState,
  reducers: {
    setItems: (state, action: PayloadAction<InventoryItem[]>) => {
      state.items = action.payload;
    },

    addItem: (state, action: PayloadAction<InventoryItem>) => {
      state.items.unshift(action.payload);
    },

    updateItem: (state, action: PayloadAction<InventoryItem>) => {
      const index = state.items.findIndex(item => item.id === action.payload.id);
      if (index !== -1) {
        state.items[index] = action.payload;
      }
    },

    removeItems: (state, action: PayloadAction<string[]>) => {
      state.items = state.items.filter(item => !action.payload.includes(item.id));
    },

    setSelectedItems: (state, action: PayloadAction<string[]>) => {
      state.selectedItems = action.payload;
    },

    toggleItemSelection: (state, action: PayloadAction<string>) => {
      const itemId = action.payload;
      const index = state.selectedItems.indexOf(itemId);
      if (index === -1) {
        state.selectedItems.push(itemId);
      } else {
        state.selectedItems.splice(index, 1);
      }
    },

    selectAllItems: (state) => {
      state.selectedItems = state.items.map(item => item.id);
    },

    clearSelection: (state) => {
      state.selectedItems = [];
    },

    setFilters: (state, action: PayloadAction<Partial<InventoryFilters>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },

    resetFilters: (state) => {
      state.filters = initialState.filters;
    },

    setViewMode: (state, action: PayloadAction<"cards" | "list">) => {
      state.viewMode = action.payload;
    },

    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },

    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },

    setPagination: (state, action: PayloadAction<Partial<InventoryState["pagination"]>>) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
  },
});

export const {
  setItems,
  addItem,
  updateItem,
  removeItems,
  setSelectedItems,
  toggleItemSelection,
  selectAllItems,
  clearSelection,
  setFilters,
  resetFilters,
  setViewMode,
  setLoading,
  setError,
  setPagination,
} = inventorySlice.actions;

export default inventorySlice.reducer;