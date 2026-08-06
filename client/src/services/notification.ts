import {
  requestPermissionAndGetToken,
  onForegroundMessage,
  getExistingPermissionToken,
  getNotificationPermissionState,
} from '../utils/firebase';
import { api } from './api';
import { store } from '../store';
import { addNotification, setLoading, setError, setNotifications, markAsRead, markAllAsRead, resetState, clearNotifications, type Notification } from '../store/notificationSlice';
import { resolveNotificationTarget } from '@/utils/notificationNavigation';

let notificationsInitialized = false;
let foregroundListenerBound = false;
let registeredPushToken: string | null = null;
let hasFetchedNotificationsOnce = false;
const seenNotificationIds = new Set<string>();
let notificationPoller: number | null = null;

const isNotificationAuthReady = () => {
  const { token, user } = store.getState().auth;
  return Boolean(token && user);
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

/** PNG in /public — Chrome often ignores SVG for Web Notification icons. */
const NOTIFICATION_ICON = '/notification-icon.png';

const showBrowserNotification = (title: string, body: string, data?: Record<string, unknown>) => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  const notification = new Notification(title, {
    body,
    data,
    icon: NOTIFICATION_ICON,
  });

  notification.onclick = () => {
    window.focus();
    window.location.href = resolveNotificationTarget(data);
    notification.close();
  };
};

const registerNotificationToken = async (token: string) => {
  if (!token || registeredPushToken === token) {
    return;
  }

  await api.post('/notifications/register-token', {
    fcmToken: token,
  });

  registeredPushToken = token;
};

const bindForegroundListener = () => {
  if (foregroundListenerBound) {
    return;
  }

  onForegroundMessage((payload) => {
    console.log('Foreground notification:', payload);
    const notification = {
      id: payload.data?.notificationId || Date.now().toString(),
      title: payload.notification.title,
      body: payload.notification.body,
      data: payload.data,
      read_at: null,
      created_at: new Date().toISOString(),
    };

    seenNotificationIds.add(notification.id);
    store.dispatch(addNotification(notification));
    showBrowserNotification(notification.title, notification.body, notification.data);
  });

  foregroundListenerBound = true;
};

const stopNotificationPolling = () => {
  if (notificationPoller !== null) {
    window.clearInterval(notificationPoller);
    notificationPoller = null;
  }

  window.removeEventListener('beforeunload', stopNotificationPolling);
};

export const stopNotifications = () => {
  stopNotificationPolling();
  notificationsInitialized = false;
  registeredPushToken = null;
  hasFetchedNotificationsOnce = false;
  seenNotificationIds.clear();
  store.dispatch(resetState());
};

const startNotificationPolling = () => {
  if (notificationPoller !== null) return;

  const intervalEnvValue = (import.meta as ImportMeta)?.env?.VITE_NOTIFICATIONS_POLL_INTERVAL_MS;
  const intervalMs = Number(intervalEnvValue ?? 60000);
  const pollIntervalMs = Number.isFinite(intervalMs) && intervalMs > 0 ? intervalMs : 60000;

  const mergeNotifications = (latest: Notification[], existing: Notification[]) => {
    const latestIds = new Set(latest.map((item) => item.id));
    const dedupedExisting = existing.filter((item) => !latestIds.has(item.id));
    return [...latest, ...dedupedExisting];
  };

  const poll = async () => {
    if (!isNotificationAuthReady()) {
      stopNotifications();
      return;
    }

    try {
      const response = await api.get('/notifications', { params: { page: 1, limit: 10 } });
      const { notifications, unreadCount } = response.data?.data || {};
      const nextNotifications: Notification[] = Array.isArray(notifications) ? notifications : [];

      const previouslySeen = new Set(seenNotificationIds);
      const state = store.getState().notifications;
      const merged = mergeNotifications(nextNotifications, state.notifications);

      merged.forEach((item) => {
        if (item?.id) {
          seenNotificationIds.add(item.id);
        }
      });

      // Keep the list aligned with the latest server data so the bell dropdown shows new items.
      store.dispatch(setNotifications({
        notifications: merged,
        unreadCount: typeof unreadCount === 'number' ? unreadCount : state.unreadCount,
        page: state.pagination.page,
        limit: state.pagination.limit,
        total: response.data?.data?.total ?? state.pagination.total,
        append: false,
      }));

      // Show a browser popup only for genuinely new arrivals (not when opening the bell).
      if (hasFetchedNotificationsOnce) {
        nextNotifications.forEach((item) => {
          if (!item?.id || previouslySeen.has(item.id)) {
            return;
          }

          if (!item.read_at) {
            showBrowserNotification(item.title, item.body, item.data);
          }
        });
      } else {
        // Seed seen ids on the very first sync to avoid popup floods on initial load.
        nextNotifications.forEach((item) => {
          if (item?.id) {
            seenNotificationIds.add(item.id);
          }
        });
        hasFetchedNotificationsOnce = true;
      }
    } catch {
      // Silent: polling is best-effort. Main list fetch handles errors visibly.
    }
  };

  void poll();
  notificationPoller = window.setInterval(() => {
    void poll();
  }, pollIntervalMs);

  window.addEventListener('beforeunload', stopNotificationPolling);
};

export const initNotifications = async () => {
  if (notificationsInitialized) {
    return;
  }

  if (!isNotificationAuthReady()) {
    return;
  }

  let token: string | null = null;
  const permissionState = getNotificationPermissionState();

  if (permissionState === 'granted') {
    token = await getExistingPermissionToken();
  } else if (permissionState === 'default') {
    token = await requestPermissionAndGetToken();
  }

  if (token) {
    if (!isNotificationAuthReady()) {
      return;
    }

    await registerNotificationToken(token);
  }

  if (!isNotificationAuthReady()) {
    return;
  }

  bindForegroundListener();
  startNotificationPolling();

  notificationsInitialized = true;
};

export const enablePushNotifications = async () => {
  if (!isNotificationAuthReady()) {
    return false;
  }

  const token = await requestPermissionAndGetToken();
  if (!token) {
    return false;
  }

  if (!isNotificationAuthReady()) {
    return false;
  }

  await registerNotificationToken(token);
  bindForegroundListener();
  startNotificationPolling();
  return true;
};

export const fetchNotificationsAPI = async (page: number = 1, limit: number = 20, append = false, type?: string) => {
  if (!isNotificationAuthReady()) {
    return;
  }

  try {
    store.dispatch(setLoading(true));
    if (!append) {
      store.dispatch(clearNotifications());
    }
    const response = await api.get('/notifications', { params: { page, limit, type } });
    const { notifications, unreadCount } = response.data?.data || {};
    const nextNotifications = notifications || [];

    nextNotifications.forEach((notification: { id: string }) => {
      if (!hasFetchedNotificationsOnce) {
        seenNotificationIds.add(notification.id);
      }
    });

    store.dispatch(setNotifications({
      notifications: nextNotifications,
      unreadCount: unreadCount || 0,
      page,
      limit,
      total: response.data?.data?.total ?? 0,
      append,
    }));

    nextNotifications.forEach((notification: { id: string }) => {
      seenNotificationIds.add(notification.id);
    });

    hasFetchedNotificationsOnce = true;
    store.dispatch(setError(null));
  } catch (error: unknown) {
    store.dispatch(setError(getErrorMessage(error, 'Failed to fetch notifications')));
  } finally {
    store.dispatch(setLoading(false));
  }
};

export const markNotificationAsReadAPI = async (id: string) => {
  try {
    await api.patch(`/notifications/${id}/read`);
    store.dispatch(markAsRead(id));
  } catch (error: unknown) {
    console.error('Failed to mark as read', error);
    // Optionally dispatch error
  }
};

export const markAllNotificationsAsReadAPI = async () => {
  try {
    await api.patch('/notifications/read-all');
    store.dispatch(markAllAsRead());
  } catch (error: unknown) {
    console.error('Failed to mark all as read', error);
  }
};
