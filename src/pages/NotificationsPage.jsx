import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bell, BellOff, CheckCheck, Megaphone, RotateCcw, SearchX, AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import usePermission from '@/hooks/usePermission';
import { scrollAppContent } from '@/components/layout/DashboardLayout';
import { getErrorMessage } from '@/utils/apiHelper';
import { showToast } from '@/utils/toastUtility';
import { useDebouncedValue, useLatestRequest } from '@/features/patients/utils/listHelpers';
import notificationService from '@/features/notifications/services/notificationService';
import NotificationItem from '@/features/notifications/components/NotificationItem';
import NotificationFilters from '@/features/notifications/components/NotificationFilters';
import AnnouncementModal from '@/features/notifications/components/AnnouncementModal';
import {
  useUnreadCount,
  useNotificationsChanged,
  notifyNotificationsChanged,
  adjustUnreadCount,
} from '@/features/notifications/hooks/useNotificationSync';
import { groupByDate, safeLink, NOTIFICATION_TYPES, SEVERITIES } from '@/features/notifications/utils/notificationUi';

const SOURCE = 'notifications-page';
const PAGE_SIZE = 20;
const UNDO_MS = 5000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Read + sanitise the filter state from the URL query string. */
const readFilters = (params) => {
  const status = params.get('status');
  const type = params.get('type');
  const severity = params.get('severity');
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const page = parseInt(params.get('page') || '1', 10);
  return {
    status: ['unread', 'read'].includes(status) ? status : 'all',
    type: NOTIFICATION_TYPES.includes(type) ? type : 'all',
    severity: SEVERITIES.includes(severity) ? severity : 'all',
    from: DATE_RE.test(from) ? from : '',
    to: DATE_RE.test(to) ? to : '',
    q: (params.get('q') || '').slice(0, 100),
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
};

const URL_KEYS = { status: 'status', type: 'type', severity: 'severity', from: 'from', to: 'to', q: 'q', page: 'page' };
const DEFAULTS = { status: 'all', type: 'all', severity: 'all', from: '', to: '', q: '', page: 1 };

/** Filters -> API params (only what is set). */
const toApiParams = (f, extra = {}) => {
  const p = { ...extra };
  if (f.status !== 'all') p.status = f.status;
  if (f.type !== 'all') p.type = f.type;
  if (f.severity !== 'all') p.severity = f.severity;
  if (f.from) p.startDate = f.from;
  if (f.to) p.endDate = f.to;
  if (f.q) p.search = f.q;
  return p;
};

// Pending dismissals live at module level so leaving the page still commits them.
const pendingDismissals = new Map();

const ListSkeleton = () => (
  <div className="divide-y divide-slate-100 dark:divide-slate-800" aria-busy="true" aria-label="Loading notifications">
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} className="flex items-start gap-3 px-4 sm:px-5 py-4">
        <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
    ))}
  </div>
);

export const NotificationsPage = () => {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();
  const canManage = hasPermission('notifications.manage');
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => readFilters(searchParams), [searchParams]);

  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState(null);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, limit: PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [hiddenIds, setHiddenIds] = useState(() => new Set());
  const [markingAll, setMarkingAll] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const unreadTotal = useUnreadCount();
  const request = useLatestRequest();

  // ── URL-synced filters ──
  const updateFilters = useCallback(
    (changes, { replace = false, resetPage = true } = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(changes).forEach(([k, v]) => {
            const key = URL_KEYS[k];
            if (!key) return;
            if (v === undefined || v === null || v === '' || v === DEFAULTS[k]) next.delete(key);
            else next.set(key, String(v));
          });
          if (resetPage && !('page' in changes)) next.delete('page');
          return next;
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  // Search box: local state, debounced 300ms into the URL; follows URL on back/forward.
  const [searchInput, setSearchInput] = useState(filters.q);
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  useEffect(() => {
    const q = debouncedSearch.trim();
    if (q !== filters.q) updateFilters({ q }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);
  useEffect(() => {
    setSearchInput((prev) => (prev.trim() === filters.q ? prev : filters.q));
  }, [filters.q]);

  // ── Data ──
  const load = useCallback(
    async ({ silent = false } = {}) => {
      const id = request.next();
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await notificationService.getNotifications(toApiParams(filters, { page: filters.page, limit: PAGE_SIZE }));
        if (!request.isLatest(id)) return;
        const data = res?.data || {};
        setItems(Array.isArray(data.notifications) ? data.notifications : []);
        setCounts(data.counts || null);
        setMeta(res?.meta || { page: 1, totalPages: 1, total: 0, limit: PAGE_SIZE });
        setHiddenIds((prev) => (prev.size ? new Set([...prev].filter((x) => pendingDismissals.has(x))) : prev));
        // Out-of-range page (e.g. after dismissing the last item on a page): step back.
        if (res?.meta && filters.page > 1 && filters.page > res.meta.totalPages) {
          updateFilters({ page: res.meta.totalPages > 1 ? res.meta.totalPages : '' }, { replace: true, resetPage: false });
        }
      } catch (err) {
        if (!request.isLatest(id)) return;
        setError(getErrorMessage(err, 'Failed to load notifications'));
        if (!silent) setItems([]);
      } finally {
        if (request.isLatest(id)) setLoading(false);
      }
    },
    [filters, request, updateFilters]
  );

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  // Changes made from the navbar bell (or elsewhere) refresh this list quietly.
  useNotificationsChanged(() => load({ silent: true }), SOURCE);

  const hasActiveFilters =
    filters.status !== 'all' || filters.type !== 'all' || filters.severity !== 'all' || !!filters.from || !!filters.to || !!filters.q;
  const hasScopeFilters = filters.type !== 'all' || filters.severity !== 'all' || !!filters.from || !!filters.to || !!filters.q;

  const visibleItems = useMemo(() => items.filter((n) => !hiddenIds.has(n._id)), [items, hiddenIds]);
  const groups = useMemo(() => groupByDate(visibleItems), [visibleItems]);

  const setBusy = (id, on) =>
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const patchItem = (id, changes) => setItems((prev) => prev.map((x) => (x._id === id ? { ...x, ...changes } : x)));
  const shiftUnread = (delta) =>
    setCounts((prev) => (prev ? { ...prev, unread: Math.max(0, prev.unread + delta), read: Math.max(0, prev.read - delta) } : prev));

  // ── Actions ──
  const setRead = async (n, isRead) => {
    if (busyIds.has(n._id)) return;
    setBusy(n._id, true);
    patchItem(n._id, { isRead });
    shiftUnread(isRead ? -1 : 1);
    adjustUnreadCount(isRead ? -1 : 1);
    try {
      await (isRead ? notificationService.markRead(n._id) : notificationService.markUnread(n._id));
    } catch (err) {
      showToast.error(getErrorMessage(err, 'Failed to update notification'));
    } finally {
      setBusy(n._id, false);
      notifyNotificationsChanged(SOURCE);
      // A status-filtered list should drop the item; other lists just reconcile counts.
      load({ silent: true });
    }
  };

  const handleOpen = (n) => {
    if (!n.isRead) setRead(n, true);
    const link = safeLink(n.link);
    if (link) navigate(link);
  };

  const handleDismiss = (n) => {
    const id = n._id;
    setHiddenIds((prev) => new Set(prev).add(id));
    if (!n.isRead) adjustUnreadCount(-1);

    const commit = async () => {
      pendingDismissals.delete(id);
      try {
        await notificationService.dismiss(id);
      } catch (err) {
        showToast.error(getErrorMessage(err, 'Failed to dismiss notification'));
        setHiddenIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } finally {
        notifyNotificationsChanged(SOURCE);
        load({ silent: true });
      }
    };
    pendingDismissals.set(id, setTimeout(commit, UNDO_MS));

    const undo = () => {
      const timer = pendingDismissals.get(id);
      if (!timer) return;
      clearTimeout(timer);
      pendingDismissals.delete(id);
      setHiddenIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      if (!n.isRead) adjustUnreadCount(1);
    };

    toast(
      (t) => (
        <span className="flex items-center gap-3 text-sm">
          <span>Notification dismissed</span>
          <button
            type="button"
            onClick={() => {
              undo();
              toast.dismiss(t.id);
            }}
            className="font-bold text-primary-300 hover:text-primary-200 underline-offset-2 hover:underline cursor-pointer"
          >
            Undo
          </button>
        </span>
      ),
      {
        duration: UNDO_MS,
        position: 'bottom-center',
        style: { borderRadius: '10px', background: '#0f172a', color: '#fff', border: '1px solid #1e293b' },
      }
    );
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      const res = await notificationService.markAllRead(hasScopeFilters ? toApiParams({ ...filters, status: 'all' }) : {});
      const modified = res?.data?.modified ?? 0;
      showToast.success(modified ? `Marked ${modified} notification${modified === 1 ? '' : 's'} as read` : 'Everything is already read');
      notifyNotificationsChanged(SOURCE);
      load({ silent: true });
    } catch (err) {
      showToast.error(getErrorMessage(err, 'Failed to mark notifications as read'));
    } finally {
      setMarkingAll(false);
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  // ── Empty state copy per filter ──
  let empty;
  if (filters.status === 'unread' && !hasScopeFilters) {
    empty = { icon: CheckCheck, title: "You're all caught up", description: 'There are no unread notifications. New alerts will show up here.' };
  } else if (hasActiveFilters) {
    empty = {
      icon: SearchX,
      title: 'No notifications match these filters',
      description: 'Try a different type, severity or date range, or clear the filters.',
      actionLabel: 'Reset filters',
      onAction: resetFilters,
    };
  } else {
    empty = { icon: BellOff, title: "You're all caught up", description: 'No notifications yet. Stock, expiry, payment and follow-up alerts will appear here.' };
  }

  const unreadInView = counts?.unread ?? 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400 shrink-0">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">Notifications</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1" aria-live="polite">
              {unreadTotal === null
                ? 'Alerts and announcements for your role'
                : unreadTotal > 0
                  ? `${unreadTotal} unread notification${unreadTotal === 1 ? '' : 's'}`
                  : 'You have no unread notifications'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            leftIcon={CheckCheck}
            onClick={handleMarkAll}
            isLoading={markingAll}
            isDisabled={!unreadInView}
            data-testid="mark-all-read"
          >
            {hasScopeFilters ? 'Mark filtered as read' : 'Mark all as read'}
          </Button>
          {canManage && (
            <Button leftIcon={Megaphone} onClick={() => setShowAnnouncement(true)}>
              New announcement
            </Button>
          )}
        </div>
      </div>

      <NotificationFilters
        filters={filters}
        counts={counts}
        searchInput={searchInput}
        onSearchInput={setSearchInput}
        onChange={(changes) => updateFilters(changes)}
        onReset={resetFilters}
        hasActiveFilters={hasActiveFilters || !!searchInput}
      />

      {/* List */}
      <Card className="overflow-hidden hover:shadow-sm">
        {loading && <ListSkeleton />}

        {!loading && error && (
          <div className="flex flex-col items-center justify-center text-center px-6 py-12" role="alert">
            <div className="p-3 rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 mb-3">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">Couldn't load notifications</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4 max-w-sm">{error}</p>
            <Button size="sm" variant="outline" leftIcon={RotateCcw} onClick={() => setReloadKey((k) => k + 1)}>
              Try again
            </Button>
          </div>
        )}

        {!loading && !error && visibleItems.length === 0 && (
          <div className="px-4 sm:px-6 py-2">
            <EmptyState {...empty} />
          </div>
        )}

        {!loading && !error && visibleItems.length > 0 && (
          <div>
            {groups.map((g, gi) => (
              <section key={g.key} aria-labelledby={`notif-group-${g.key}`}>
                <h3
                  id={`notif-group-${g.key}`}
                  className={`px-4 sm:px-5 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800 ${gi ? 'border-t' : ''}`}
                >
                  {g.label}
                  <span className="ml-1.5 font-semibold text-slate-400 dark:text-slate-500">{g.items.length}</span>
                </h3>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {g.items.map((n) => (
                    <NotificationItem
                      key={n._id}
                      notification={n}
                      busy={busyIds.has(n._id)}
                      onOpen={handleOpen}
                      onToggleRead={(x) => setRead(x, !x.isRead)}
                      onDismiss={handleDismiss}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        {!loading && !error && meta.total > 0 && (
          <div className="border-t border-slate-100 dark:border-slate-800 px-3">
            <Pagination
              currentPage={meta.page || filters.page}
              totalPages={meta.totalPages || 1}
              totalItems={meta.total}
              itemsPerPage={meta.limit || PAGE_SIZE}
              onPageChange={(p) => {
                updateFilters({ page: p > 1 ? p : '' }, { resetPage: false });
                scrollAppContent();
              }}
            />
          </div>
        )}
      </Card>

      {canManage && (
        <AnnouncementModal
          isOpen={showAnnouncement}
          onClose={() => setShowAnnouncement(false)}
          onCreated={() => {
            notifyNotificationsChanged(SOURCE);
            load({ silent: true });
          }}
        />
      )}
    </div>
  );
};

export default NotificationsPage;
