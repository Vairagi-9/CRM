import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const hasFirebaseMessagingConfig = () => {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.storageBucket &&
    firebaseConfig.messagingSenderId &&
    firebaseConfig.appId &&
    import.meta.env.VITE_FIREBASE_VAPID_KEY,
  );
};

const isMessagingSupported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "Notification" in window &&
  window.isSecureContext;
 
const app = hasFirebaseMessagingConfig() ? initializeApp(firebaseConfig) : null;
export const messaging = app && isMessagingSupported() ? getMessaging(app) : null;

export const getNotificationPermissionState = () => {
  if (!("Notification" in window)) {
    return "unsupported";
  }

  return Notification.permission;
};

const buildServiceWorkerUrl = () => {
  const params = new URLSearchParams({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
  });

  return `/firebase-messaging-sw.js?${params.toString()}`;
};

const registerMessagingServiceWorker = async () => {
  if (!("serviceWorker" in navigator)) {
    throw new Error("Service workers are not supported in this browser");
  }

  return navigator.serviceWorker.register(buildServiceWorkerUrl());
};

export const requestPermissionAndGetToken = async () => {
  try {
    if (!hasFirebaseMessagingConfig()) {
      console.warn(
        "Firebase messaging is not configured. Skipping notification setup.",
      );
      return null;
    }

    if (!("Notification" in window)) {
      console.warn("Browser notifications are not supported");
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      if (!messaging) {
        console.warn("Messaging not initialized");
        return null;
      }

      const serviceWorkerRegistration = await registerMessagingServiceWorker();
      const token = await getToken(messaging, {
        vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
        serviceWorkerRegistration,
      });
      return token;
    } else {
      console.warn("Notification permission denied");
      return null;
    }
  } catch (error) {
    console.error("Error getting token", error);
    return null;
  }
};

export const getExistingPermissionToken = async () => {
  try {
    if (!hasFirebaseMessagingConfig()) {
      return null;
    }

    if (
      !messaging ||
      !("Notification" in window) ||
      Notification.permission !== "granted"
    ) {
      return null;
    }

    const serviceWorkerRegistration = await registerMessagingServiceWorker();
    return getToken(messaging, {
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration,
    });
  } catch (error) {
    console.error("Error getting existing token", error);
    return null;
  }
};

export const onForegroundMessage = (callback: (payload: any) => void) => {
  if (!messaging) {
    return;
  }

  onMessage(messaging, (payload) => {
    callback(payload);
  });
};
