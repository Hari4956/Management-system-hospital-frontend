import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, ArrowRight, RotateCcw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { getErrorMessage } from '@/utils/apiHelper';
import { showToast } from '@/utils/toastUtility';
import notificationService from '@/features/notifications/services/notificationService';
import NotificationItem from '@/features/notifications/components/NotificationItem';
import {
  useNotificationsChanged,
  notifyNotificationsChanged,
  adjustUnreadCount,
} from '@/features/notifications/hooks/useNotificationSync';
import { safeLink } from '@/features/notifications/utils/notificationUi';

const SOURCE = 'settings-notification-center';

/**
 * Settings > Notifications: a short summary of the latest notifications.
 * The full inbox (filters, read/unread, dismiss, announcements) lives at /notifications.
 */
export const NotificationCenter = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await notificationService.getNotifications({ limit: 5 });
      setItems(res?.data?.notifications || []);
      setCounts(res?.data?.counts || null);
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Failed to load notifications'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useNotificationsChanged(load, SOURCE);

  const handleOpen = async (n) => {
    if (!n.isRead) {
      setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
      adjustUnreadCount(-1);
      try {
        await notificationService.markRead(n._id);
      } catch (error) {
        showToast.error(getErrorMessage(error, 'Failed to mark notification as read'));
      }
      notifyNotificationsChanged(SOURCE);
    }
    const link = safeLink(n.link);
    if (link) navigate(link);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-sm font-extrabold flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            Notification Center
            {counts && (
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">({counts.unread} unread)</span>
            )}
          </CardTitle>
          <CardDescription>Latest alerts for your role. Open the inbox to filter, mark read or dismiss.</CardDescription>
        </div>
        <Link
          to="/notifications"
          className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
        >
          Open inbox <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          {isLoading && (
            <div className="p-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          )}
          {!isLoading && loadError && (
            <div className="p-4 text-center">
              <p className="text-xs text-rose-600 dark:text-rose-400">{loadError}</p>
              <button
                type="button"
                onClick={load}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Retry
              </button>
            </div>
          )}
          {!isLoading && !loadError && items.length === 0 && (
            <p className="p-4 text-xs text-slate-500 dark:text-slate-400">You're all caught up. No notifications.</p>
          )}
          {!isLoading && !loadError && items.length > 0 && (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((n) => (
                <NotificationItem key={n._id} notification={n} onOpen={handleOpen} compact />
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default NotificationCenter;
