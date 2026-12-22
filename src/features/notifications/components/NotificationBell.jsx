import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ArrowRight, BellOff, RotateCcw } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { getErrorMessage } from '@/utils/apiHelper';
import { showToast } from '@/utils/toastUtility';
import notificationService from '../services/notificationService';
import NotificationItem from './NotificationItem';
import {
  useUnreadCount,
  useUnreadCountPolling,
  useNotificationsChanged,
  notifyNotificationsChanged,
  adjustUnreadCount,
  setUnreadCount,
} from '../hooks/useNotificationSync';
import { safeLink } from '../utils/notificationUi';

const SOURCE = 'navbar-bell';
const LATEST = 6;

/**
 * Navbar bell: unread badge (polled every 60s + on focus) and a dropdown with the
 * latest notifications. `open`/`onOpenChange` let the navbar close other menus.
 */
export const NotificationBell = ({ open, onOpenChange }) => {
  const navigate = useNavigate();
  const unread = useUnreadCount();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const wrapRef = useRef(null);
  const reqId = useRef(0);

  useUnreadCountPolling(true, 60000);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const res = await notificationService.getNotifications({ limit: LATEST, page: 1 });
      if (id !== reqId.current) return;
      setItems(res?.data?.notifications || []);
      if (res?.data?.counts) setUnreadCount(res.data.counts.unread);
    } catch (err) {
      if (id !== reqId.current) return;
      setError(getErrorMessage(err, 'Failed to load notifications'));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  // Another view changed something: refresh the open dropdown.
  useNotificationsChanged(() => {
    if (open) load();
  }, SOURCE);

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) onOpenChange(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onOpenChange]);

  const handleOpen = async (n) => {
    const link = safeLink(n.link);
    if (!n.isRead) {
      setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
      adjustUnreadCount(-1);
      notificationService
        .markRead(n._id)
        .then(() => notifyNotificationsChanged(SOURCE))
        .catch((err) => {
          showToast.error(getErrorMessage(err, 'Failed to mark notification as read'));
          notifyNotificationsChanged(SOURCE);
        });
    }
    if (link) {
      onOpenChange(false);
      navigate(link);
    }
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllRead();
      setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
      setUnreadCount(0);
      notifyNotificationsChanged(SOURCE);
    } catch (err) {
      showToast.error(getErrorMessage(err, 'Failed to mark notifications as read'));
    } finally {
      setMarkingAll(false);
    }
  };

  const badge = unread > 99 ? '99+' : unread;

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        className="relative inline-flex items-center justify-center p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-haspopup="true"
        aria-expanded={open}
        title="Notifications"
        data-testid="notification-bell"
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span
            data-testid="notification-badge"
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold leading-[18px] text-center ring-2 ring-white dark:ring-slate-900"
          >
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed sm:absolute left-2 right-2 sm:left-auto sm:right-0 top-16 sm:top-auto mt-0 sm:mt-2 sm:w-96 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl animate-fade-in z-50 overflow-hidden"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">Notifications</span>
              {unread > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                  {unread} new
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleMarkAll}
              disabled={markingAll || !unread}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          </div>

          <div className="max-h-[60vh] sm:max-h-96 overflow-y-auto p-1.5">
            {loading && items.length === 0 && (
              <div className="space-y-2 p-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="w-8 h-8 rounded-xl shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!loading && error && (
              <div className="p-4 text-center">
                <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
                <button
                  type="button"
                  onClick={load}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Retry
                </button>
              </div>
            )}
            {!loading && !error && items.length === 0 && (
              <div className="py-8 px-4 text-center">
                <BellOff className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">You're all caught up</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">New alerts will appear here.</p>
              </div>
            )}
            {!error && items.length > 0 && (
              <ul className="space-y-0.5">
                {items.map((n) => (
                  <NotificationItem key={n._id} notification={n} onOpen={handleOpen} compact />
                ))}
              </ul>
            )}
          </div>

          <Link
            to="/notifications"
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            View all notifications <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
