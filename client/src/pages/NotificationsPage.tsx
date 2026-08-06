import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { selectNotifications, selectNotificationsLoading, selectPagination, selectUnreadCount } from '../store/notificationSlice';
import { fetchNotificationsAPI, markNotificationAsReadAPI, markAllNotificationsAsReadAPI } from '../services/notification';
import { resolveNotificationTarget } from '@/utils/notificationNavigation';
import { Filter } from 'lucide-react';
import Button from '@/components/common/Button';
import CommonFilterPanel, { type FilterFieldConfig, type FilterValues } from '@/components/core/table/CommonFilterPanel';

const formatNotificationTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};

const MODULE_OPTIONS = [
  { value: 'activity', label: 'Activity' },
  { value: 'task', label: 'Tasks' },
  { value: 'ticket', label: 'Tickets' },
  { value: 'project', label: 'Projects' },
  { value: 'invoice', label: 'Invoices' },
  { value: 'lead', label: 'Leads' },
  { value: 'follow_up', label: 'Follow Ups' },
  { value: 'report', label: 'Reports' },
  { value: 'announcement', label: 'Announcements' },
  { value: 'expense', label: 'Expenses' },
  { value: 'order', label: 'Orders' },
  { value: 'inventory', label: 'Inventory' },
  { value: 'document', label: 'Documents' },
  { value: 'contact', label: 'Contacts' },
  { value: 'company', label: 'Companies' },
  { value: 'testing_device', label: 'Testing Devices' },
  { value: 'user', label: 'Users' },
  { value: 'stages', label: 'Stages' },
];

const COMMENT_MODULE_OPTIONS = [
  { value: 'activity_comment', label: 'Activity Comments' },
  { value: 'task_comment', label: 'Task Comments' },
  { value: 'ticket_comment', label: 'Ticket Comments' },
  { value: 'follow_up_comment', label: 'Follow Up Comments' },
  { value: 'announcement_comment', label: 'Announcement Comments' },
];

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const notifications = useSelector(selectNotifications);
  const unreadCount = useSelector(selectUnreadCount);
  const loading = useSelector(selectNotificationsLoading);
  const pagination = useSelector(selectPagination);
  
  const [page, setPage] = useState(1);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState<FilterValues>({});
  const [pendingFilters, setPendingFilters] = useState<FilterValues>({});
  const pendingFiltersRef = useRef<FilterValues>({});

  const activeType = typeof filters.type === 'string' && filters.type.trim() 
    ? filters.type 
    : typeof filters.comment_type === 'string' && filters.comment_type.trim()
    ? filters.comment_type
    : undefined;

  useEffect(() => {
    fetchNotificationsAPI(page, 20, page > 1, activeType);
  }, [page, activeType]);

  const hasMore = notifications.length < pagination.total;

  const handleNotificationClick = (id: string, data: Record<string, unknown> | null | undefined) => {
    void markNotificationAsReadAPI(id);
    navigate(resolveNotificationTarget(data));
  };

  const filterFields = useMemo<FilterFieldConfig[]>(() => [
    {
      key: 'type',
      label: 'Module Type',
      type: 'select',
      options: MODULE_OPTIONS,
      placeholder: 'Select module type...',
      useAsyncSelect: true,
      disabled: (filters) => !!filters.comment_type,
    },
    {
      key: 'comment_type',
      label: 'Comment Type',
      type: 'select',
      options: COMMENT_MODULE_OPTIONS,
      placeholder: 'Select comment type...',
      useAsyncSelect: true,
      disabled: (filters) => !!filters.type,
    },
  ], []);



  const handleApplyFilters = () => {
    setFilters(pendingFiltersRef.current);
    setShowFilterPanel(false);
    setPage(1);
  };

  const handleClearFilters = () => {
    setPendingFilters({});
    pendingFiltersRef.current = {};
    setFilters({});
    setShowFilterPanel(false);
    setPage(1);
  };

  const handleFiltersChange = (newFilters: FilterValues) => {
    setPendingFilters(newFilters);
    pendingFiltersRef.current = newFilters;
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Latest updates sent to your account.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={() => void markAllNotificationsAsReadAPI()}
            disabled={unreadCount <= 0}
          >
            Mark all as read
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowFilterPanel(true)}
          >
            <Filter className="h-4 w-4" />
            Filters
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
        {loading && notifications.length === 0 ? (
          <div className="px-6 py-10 text-sm text-neutral-500 dark:text-neutral-400 flex items-center justify-center gap-2">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 border-t-brand-600 dark:border-neutral-600 dark:border-t-brand-400" />
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-6 py-10 text-sm text-neutral-500 dark:text-neutral-400">
            No notifications found.
          </div>
        ) : (
          notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNotificationClick(item.id, item.data)}
              className={`w-full text-left px-6 py-4 border-b last:border-b-0 border-neutral-100 transition-colors dark:border-neutral-800 ${
                item.read_at
                  ? 'bg-transparent hover:bg-neutral-50 dark:hover:bg-neutral-800/60'
                  : 'bg-brand-50/60 hover:bg-brand-50 dark:bg-brand-900/20 dark:hover:bg-brand-900/30 border-l-4 border-l-brand-500 pl-5'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {item.title}
                  </div>
                  <div className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                    {item.body}
                  </div>
                  <div className="mt-2 text-xs text-neutral-400 dark:text-neutral-500">
                    {formatNotificationTime(item.created_at)}
                  </div>
                </div>

                <div className="shrink-0 text-sm font-medium text-brand-600 dark:text-brand-400">
                  {item.read_at ? 'Open' : 'Open & mark read'}
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      {hasMore && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-brand-600 hover:text-brand-700 disabled:text-neutral-400 dark:text-brand-400"
          >
            {loading ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}

      <CommonFilterPanel
        open={showFilterPanel}
        onClose={() => setShowFilterPanel(false)}
        filterFields={filterFields}
        filters={pendingFilters}
        onFiltersChange={handleFiltersChange}
        onApplyFilters={handleApplyFilters}
        onClearFilters={handleClearFilters}
        entityKey="notifications"
        title="Notification Filters"
        hideSaved={true}
      />
    </div>
  );
};
