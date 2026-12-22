import { useEffect, useRef, useSyncExternalStore } from 'react';
import notificationService from '../services/notificationService';

/**
 * Tiny shared store for the unread badge + a "notifications changed" event bus, so the
 * navbar bell, the notifications page and the settings card stay in sync without Redux.
 */
const CHANGE_EVENT = 'carepulse:notifications-changed';

let unread = null;
let inFlight = null;
const listeners = new Set();

const emit = () => listeners.forEach((l) => l());
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => unread;

export const setUnreadCount = (value) => {
  const next = Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : null;
  if (next === unread) return;
  unread = next;
  emit();
};

/** Optimistically shift the badge (e.g. -1 after marking one read); a refresh corrects it. */
export const adjustUnreadCount = (delta) => {
  if (unread === null) return;
  setUnreadCount(unread + delta);
};

/** Fetch the unread count (concurrent callers share one request). Never throws. */
export const refreshUnreadCount = () => {
  if (!inFlight) {
    inFlight = notificationService
      .getUnreadCount()
      .then((res) => {
        setUnreadCount(res?.data?.unread ?? 0);
        return unread;
      })
      .catch(() => unread)
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
};

export const resetNotificationState = () => setUnreadCount(null);

/**
 * Announce that notifications changed (read/unread/dismiss/create). Other views refetch;
 * the badge is refreshed from the server. `source` lets a view ignore its own events.
 */
export const notifyNotificationsChanged = (source = 'unknown') => {
  refreshUnreadCount();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { source } }));
  }
};

/** Current unread count (null until first loaded). */
export const useUnreadCount = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

/** Run `handler` whenever another view reports a change. */
export const useNotificationsChanged = (handler, source) => {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    const onChange = (e) => {
      if (e?.detail?.source && e.detail.source === source) return;
      ref.current?.(e?.detail);
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, [source]);
};

/**
 * Keeps the badge fresh: loads now, polls every `intervalMs` while the tab is visible,
 * and refreshes when the window regains focus / the tab becomes visible again.
 */
export const useUnreadCountPolling = (enabled = true, intervalMs = 60000) => {
  useEffect(() => {
    if (!enabled) return undefined;
    refreshUnreadCount();
    const tick = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') refreshUnreadCount();
    };
    const id = setInterval(tick, intervalMs);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshUnreadCount();
    };
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, intervalMs]);
};
