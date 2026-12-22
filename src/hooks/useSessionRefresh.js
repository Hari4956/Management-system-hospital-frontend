import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import API from '@/services/api';
import { profileUpdated } from '@/store/slices/authSlice';

const REFRESH_EVERY_MS = 60 * 1000;
const MIN_GAP_MS = 15 * 1000;

const sameList = (a = [], b = []) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

/**
 * Keeps the signed-in user's role and permissions in step with the server, so a change an
 * admin makes in Settings > Roles & Permissions shows up (menus, pages, buttons) without
 * signing out. Runs on load, when the tab regains focus, and every minute while visible.
 * The server already enforces the live permissions on every request; this only updates the UI.
 */
export const useSessionRefresh = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const userRef = useRef(user);
  userRef.current = user;
  const lastRun = useRef(0);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const refresh = async (force = false) => {
      const now = Date.now();
      if (inFlight.current || (!force && now - lastRun.current < MIN_GAP_MS)) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      inFlight.current = true;
      lastRun.current = now;
      try {
        const res = await API.get('/auth/profile');
        const fresh = res?.data?.user;
        const current = userRef.current;
        if (!fresh || !current) return;
        const role = fresh.role?.roleName || current.role;
        const roleId = fresh.role?._id || current.roleId;
        const permissions = Array.isArray(fresh.permissions) ? fresh.permissions : current.permissions || [];
        if (role !== current.role || String(roleId) !== String(current.roleId) || !sameList(permissions, current.permissions)) {
          dispatch(profileUpdated({ role, roleId, permissions }));
        }
      } catch {
        // Network blips are ignored; a revoked session is handled by the API interceptor.
      } finally {
        inFlight.current = false;
      }
    };

    refresh(true);
    const onFocus = () => refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(() => refresh(), REFRESH_EVERY_MS);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, [isAuthenticated, dispatch]);
};

export default useSessionRefresh;
