importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

const serviceWorkerUrl = new URL(self.location.href);
const firebaseConfig = {
  apiKey: serviceWorkerUrl.searchParams.get('apiKey') || '',
  authDomain: serviceWorkerUrl.searchParams.get('authDomain') || '',
  projectId: serviceWorkerUrl.searchParams.get('projectId') || '',
  storageBucket: serviceWorkerUrl.searchParams.get('storageBucket') || '',
  messagingSenderId: serviceWorkerUrl.searchParams.get('messagingSenderId') || '',
  appId: serviceWorkerUrl.searchParams.get('appId') || '',
};

firebase.initializeApp({
  apiKey: firebaseConfig.apiKey,
  authDomain: firebaseConfig.authDomain,
  projectId: firebaseConfig.projectId,
  storageBucket: firebaseConfig.storageBucket,
  messagingSenderId: firebaseConfig.messagingSenderId,
  appId: firebaseConfig.appId,
});

const messaging = firebase.messaging();

/** PNG in /public — Chrome does not reliably use SVG for notification icons (falls back to Chrome logo). */
const DEFAULT_NOTIFICATION_ICON = '/notification-icon.png';

const asTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');

const buildPathWithQuery = (pathname, query) => {
  const searchParams = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value) {
      searchParams.set(key, value);
    }
  });

  const search = searchParams.toString();
  return search ? `${pathname}?${search}` : pathname;
};

const resolveNotificationTarget = (data) => {
  const type = asTrimmedString(data?.type).toLowerCase();
  const activityId = asTrimmedString(data?.activityId) || asTrimmedString(data?.entityId);
  const taskId = asTrimmedString(data?.taskId);
  const ticketId = asTrimmedString(data?.ticketId) || (asTrimmedString(data?.entityName).toLowerCase() === 'ticket' ? asTrimmedString(data?.entityId) : '');
  const projectId = asTrimmedString(data?.projectId);
  const contactId = asTrimmedString(data?.contactId) || asTrimmedString(data?.contact_id) || (asTrimmedString(data?.entityName).toLowerCase() === 'contact' ? asTrimmedString(data?.entityId) : '');
  const contactType = asTrimmedString(data?.contactType) || asTrimmedString(data?.contact_type);
  const announcementId = asTrimmedString(data?.announcementId) || (asTrimmedString(data?.entityName).toLowerCase() === 'announcement' ? asTrimmedString(data?.entityId) : '');
  const invoiceId = asTrimmedString(data?.invoiceId);
  const commentId = asTrimmedString(data?.commentId);
  const entityName = asTrimmedString(data?.entityName).toLowerCase();

  if (taskId) {
    return buildPathWithQuery(`/tasks/${encodeURIComponent(taskId)}`, { commentId });
  }

  if (activityId && projectId) {
    return buildPathWithQuery(`/projects/${encodeURIComponent(projectId)}/activity/${encodeURIComponent(activityId)}`, { commentId });
  }

  if (ticketId) {
    return buildPathWithQuery(`/tickets/${encodeURIComponent(ticketId)}`, { commentId });
  }

  if (contactId) {
    return buildPathWithQuery(`/contacts/${encodeURIComponent(contactId)}`, { contact_type: contactType, commentId });
  }

  if (announcementId) {
    return buildPathWithQuery('/announcements', { announcementId, commentId });
  }

  if (invoiceId) {
    return `/invoices/${encodeURIComponent(invoiceId)}/pdf`;
  }

  if (projectId) {
    return buildPathWithQuery(`/projects/${encodeURIComponent(projectId)}`, { commentId });
  }

  if (entityName === 'ticket' || type.startsWith('ticket_')) {
    return '/tickets';
  }

  if (entityName === 'announcement' || type.startsWith('announcement_')) {
    return '/announcements';
  }

  if (entityName === 'contact') {
    return buildPathWithQuery('/contacts', { contact_type: contactType });
  }

  if (type.startsWith('task_')) {
    return '/tasks';
  }

  if (type.startsWith('contact_') || type.startsWith('follow_up')) {
    return buildPathWithQuery('/contacts', { contact_type: contactType });
  }

  if (type.startsWith('activity_') || type.startsWith('project_') || type === 'comment') {
    return '/projects';
  }

  if (type.startsWith('invoice_')) {
    return '/invoices';
  }

  return '/notifications';
};

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification?.title || 'New notification';
  const notificationOptions = {
    body: payload.notification?.body || '',
    icon: payload.notification?.icon || DEFAULT_NOTIFICATION_ICON,
    data: payload.data,
  };
  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = resolveNotificationTarget(event.notification?.data);

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        const clientUrl = new URL(client.url);
        if (clientUrl.origin === self.location.origin) {
          client.focus();
          if ('navigate' in client) {
            return client.navigate(targetUrl);
          }
          return client;
        }
      }

      return self.clients.openWindow(targetUrl);
    }),
  );
});
