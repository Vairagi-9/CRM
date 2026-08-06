/* eslint-disable @typescript-eslint/no-explicit-any */
import axios, { type AxiosError } from "axios";
import { store } from "@/store";
import { clearAuth } from "@/store/authSlice";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? "/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Separate client for refresh (avoids interceptor loop + improves performance)
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

type QueueItem = {
  resolve: () => void;
  reject: (error: unknown) => void;
};

let isRefreshing = false;
let failedQueue: QueueItem[] = [];

// Optimized queue processor
const processQueue = (error?: unknown) => {
  const queue = failedQueue;
  failedQueue = [];

  queue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve();
  });
};

api.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const originalRequest: any = error.config;

    // Fast exit for non-401 errors
    if (!error.response || error.response.status !== 401) {
      return Promise.reject(error);
    }

    const url = originalRequest?.url || "";

    // Prevent retry loops
    if (
      originalRequest?._retry ||
      url === "/auth/refresh-token" ||
      url === "/auth/login"
    ) {
      return Promise.reject(error);
    }

    // Do not attempt refresh when the client already has no active session.
    if (!store.getState().auth.token) {
      return Promise.reject(error);
    }

    // If already refreshing → queue request
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: () => resolve(api(originalRequest)),
          reject,
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      await refreshClient.post("/auth/refresh-token");

      processQueue();

      return api(originalRequest);
    } catch (err) {
      processQueue(err);
      store.dispatch(clearAuth());
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }
);

export function getErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "response" in err) {
    const res = (err as {
      response?: {
        data?: unknown;
      };
    }).response;

    if (
      res?.data &&
      typeof res.data === "object" &&
      !(res.data instanceof Blob)
    ) {
      const dataObj = res.data as {
        message?: string;
        error?: string | { message?: string };
        errors?: Array<{ field?: string; message?: string; msg?: string }>;
      };

      if (Array.isArray(dataObj.errors) && dataObj.errors.length > 0) {
        const fieldMsgs = dataObj.errors
          .map((e) => e.message || e.msg)
          .filter(Boolean);
        if (fieldMsgs.length > 0) {
          return `${dataObj.message || "Validation failed"}: ${fieldMsgs.join(", ")}`;
        }
      }

      if (dataObj.message) return dataObj.message;
      if (typeof dataObj.error === "string" && dataObj.error.trim()) return dataObj.error;
      if (typeof dataObj.error === "object" && dataObj.error?.message) {
        return dataObj.error.message;
      }
    }
  }

  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message: string }).message);
  }

  return "Something went wrong";
}

export async function getErrorMessageAsync(err: unknown): Promise<string> {
  if (err && typeof err === "object" && "response" in err) {
    const res = (err as { response?: { data?: unknown } }).response;

    if (
      res?.data instanceof Blob &&
      res.data.type.includes("application/json")
    ) {
      try {
        const text = await res.data.text();
        const parsed = JSON.parse(text) as {
          message?: string;
          error?: string | { message?: string };
          errors?: Array<{ field?: string; message?: string; msg?: string }>;
        };

        if (Array.isArray(parsed?.errors) && parsed.errors.length > 0) {
          const fieldMsgs = parsed.errors
            .map((e) => e.message || e.msg)
            .filter(Boolean);
          if (fieldMsgs.length > 0) {
            return `${parsed.message || "Validation failed"}: ${fieldMsgs.join(", ")}`;
          }
        }

        if (parsed?.message) return parsed.message;
        if (typeof parsed?.error === "string" && parsed.error.trim()) {
          return parsed.error;
        }
        if (
          typeof parsed?.error === "object" &&
          parsed.error?.message
        ) {
          return parsed.error.message;
        }
      } catch {
        // ignore parsing errors
      }
    }
  }

  return getErrorMessage(err);
}
