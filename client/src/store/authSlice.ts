import { deleteCookie, getCookie } from "@/utils/cookie";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUser, AuthState, Theme, Device } from "@/types/auth";

export type { AuthUser as User, Device };

const getInitialTheme = (): Theme => {
  const savedTheme = localStorage.getItem("theme") as Theme | null;
  return savedTheme && ["light", "dark", "system"].includes(savedTheme)
    ? savedTheme
    : "system";
};

const initialState: AuthState = {
  token: getCookie("accessToken"),
  refreshToken: getCookie("refreshToken"),
  user: null,
  permissions: null,
  theme: getInitialTheme(),
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuth: (
      state,
      action: PayloadAction<{
        token?: string;
        refreshToken?: string;
        user: AuthUser;
        permissions?: string[] | null;
      }>
    ) => {
      state.token = getCookie("accessToken") ?? state.token;
      state.refreshToken = getCookie("refreshToken") ?? state.refreshToken;
      state.user = action.payload.user;
      state.permissions = action.payload.permissions ?? state.permissions ?? null;
    },

    clearAuth: (state) => {
      state.token = null;
      state.refreshToken = null;
      state.user = null;
      state.permissions = null;
      deleteCookie("accessToken");
      deleteCookie("refreshToken");
    },

    setTheme: (state, action: PayloadAction<Theme>) => {
      state.theme = action.payload;
      localStorage.setItem("theme", action.payload);
    },
  },
});

export const { setAuth, clearAuth, setTheme } = authSlice.actions;
export default authSlice.reducer;
