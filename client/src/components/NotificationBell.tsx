import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectNotifications, selectUnreadCount, selectNotificationsLoading } from '../store/notificationSlice';
import { fetchNotificationsAPI, markAllNotificationsAsReadAPI, markNotificationAsReadAPI } from '../services/notification';
import { resolveNotificationTarget } from '@/utils/notificationNavigation';

export const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const notifications = useSelector(selectNotifications);
  const unreadCount = useSelector(selectUnreadCount);
  const loading = useSelector(selectNotificationsLoading);
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      fetchNotificationsAPI(1, 10);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleClickOutside);
    return () => document.removeEventListener('pointerdown', handleClickOutside);
  }, [open]);

  const handleNotificationClick = (id: string, data: Record<string, unknown> | null | undefined) => {
    void markNotificationAsReadAPI(id);
    setOpen(false);
    navigate(resolveNotificationTarget(data));
  };

  const handleMarkAllAsRead = () => {
    if (unreadCount <= 0) {
      return;
    }

    markAllNotificationsAsReadAPI();
  };

  const visibleNotifications = useMemo(() => notifications.slice(0, 8), [notifications]);

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="relative p-2 rounded-lg text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors duration-150"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-semibold flex items-center justify-center">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl z-[120] overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-700">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Notifications
                </div>
                <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                </div>
              </div>

              <button
                type="button"
                onClick={handleMarkAllAsRead}
                disabled={unreadCount <= 0}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50 hover:text-brand-700 disabled:cursor-not-allowed disabled:text-neutral-400 disabled:hover:bg-transparent dark:text-brand-400 dark:hover:bg-neutral-800 dark:hover:text-brand-300 dark:disabled:text-neutral-500"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="px-4 py-6 text-sm text-neutral-500 dark:text-neutral-400">
                Loading notifications...
              </div>
            ) : visibleNotifications.length === 0 ? (
              <div className="px-4 py-6 text-sm text-neutral-500 dark:text-neutral-400">
                No notifications yet.
              </div>
            ) : (
              visibleNotifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNotificationClick(item.id, item.data)}
                  className={`w-full text-left px-4 py-3 border-b border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/70 transition-colors ${
                    item.read_at ? 'bg-transparent' : 'bg-sky-50/70 dark:bg-sky-950/30'
                  }`}
                >
                  <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                    {item.title}
                  </div>
                  <div className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                    {item.body}
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="px-4 py-3 border-t border-neutral-200 dark:border-neutral-700">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
