import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./index";

export interface Notification {
  id: string;
  title: string;
  body: string;
  data: any;
  read_at: string | null;
  created_at: string;
}

export interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

const initialState: NotificationsState = {
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
  },
};

const notificationSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    setNotifications: (
      state,
      action: PayloadAction<{ notifications: Notification[]; unreadCount: number; page: number; limit: number; total?: number; append?: boolean }>
    ) => {
      state.notifications = action.payload.append
        ? [...state.notifications, ...action.payload.notifications]
        : action.payload.notifications;
      state.unreadCount = action.payload.unreadCount;
      state.pagination.page = action.payload.page;
      state.pagination.limit = action.payload.limit;
      if (action.payload.total !== undefined) {
        state.pagination.total = action.payload.total;
      }
    },

    addNotification: (state, action: PayloadAction<Notification>) => {
      state.notifications.unshift(action.payload);
      state.unreadCount += 1;
    },

    markAsRead: (state, action: PayloadAction<string>) => {
      const notification = state.notifications.find(n => n.id === action.payload);
      if (notification && !notification.read_at) {
        notification.read_at = new Date().toISOString();
        if (state.unreadCount > 0) {
          state.unreadCount -= 1;
        }
      }
    },

    markAllAsRead: (state) => {
      state.notifications.forEach(n => {
        if (!n.read_at) n.read_at = new Date().toISOString();
      });
      state.unreadCount = 0;
    },

    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },

    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },

    setPagination: (state, action: PayloadAction<Partial<NotificationsState["pagination"]>>) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },

    clearNotifications: (state) => {
      state.notifications = [];
      state.unreadCount = 0;
    },

    resetState: () => initialState,
  },
});

export const {
  setNotifications,
  addNotification,
  markAsRead,
  markAllAsRead,
  setLoading,
  setError,
  setPagination,
  clearNotifications,
  resetState,
} = notificationSlice.actions;

export const selectNotifications = (state: RootState) => state.notifications.notifications;
export const selectUnreadCount = (state: RootState) => state.notifications.unreadCount;
export const selectNotificationsLoading = (state: RootState) => state.notifications.isLoading;
export const selectNotificationsError = (state: RootState) => state.notifications.error;
export const selectPagination = (state: RootState) => state.notifications.pagination;

export default notificationSlice.reducer;
