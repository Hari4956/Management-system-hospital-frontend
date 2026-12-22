import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Activity, AlertTriangle, KeyRound, LayoutGrid, Pencil, RefreshCw, ShieldCheck } from 'lucide-react';
import useAuth from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { getErrorMessage } from '@/utils/apiHelper';
import { authStorage } from '@/utils/localStorageHelper';
import { sessionCleared } from '@/store/slices/authSlice';
import { profileService } from '@/features/profile/services/profileService';
import { PROFILE_TABS, getCompleteness } from '@/features/profile/profileUtils';
import { ProfileHeader } from '@/features/profile/components/ProfileHeader';
import { OverviewTab } from '@/features/profile/components/OverviewTab';
import { EditProfileTab } from '@/features/profile/components/EditProfileTab';
import { SecurityTab } from '@/features/profile/components/SecurityTab';
import { PermissionsTab } from '@/features/profile/components/PermissionsTab';
import { ActivityTab } from '@/features/profile/components/ActivityTab';

const TAB_ICONS = { overview: LayoutGrid, edit: Pencil, security: KeyRound, permissions: ShieldCheck, activity: Activity };
const TAB_IDS = PROFILE_TABS.map((t) => t.id);

const ProfileSkeleton = () => (
  <div className="space-y-5" aria-busy="true" aria-label="Loading profile">
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <Skeleton className="h-24 sm:h-28 rounded-none" />
      <div className="px-6 pb-6 -mt-10 flex items-end gap-4">
        <Skeleton className="w-24 h-24 rounded-full ring-4 ring-white dark:ring-slate-900" />
        <div className="flex-1 space-y-2 pb-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
      </div>
    </div>
    <Skeleton className="h-10 w-full max-w-xl rounded-xl" />
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-5/6" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
      ))}
    </div>
  </div>
);

export const ProfilePage = () => {
  const { updateUser, setTokens } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get('tab');
  const tab = TAB_IDS.includes(rawTab) ? rawTab : 'overview';
  const focusField = searchParams.get('field') || null;

  const [profileState, setProfileState] = useState({ loading: true, error: '', profile: null });
  const [activity, setActivity] = useState({ loading: false, error: '', data: null, stale: true });
  const [dirty, setDirty] = useState(false);
  const [pendingNav, setPendingNav] = useState(null); // { tab, field } | { to }
  const tabRefs = useRef({});

  const loadProfile = useCallback(async () => {
    setProfileState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const res = await profileService.getProfile();
      setProfileState({ loading: false, error: '', profile: res?.data?.user || null });
    } catch (err) {
      setProfileState({ loading: false, error: getErrorMessage(err, 'Could not load your profile'), profile: null });
    }
  }, []);

  const loadActivity = useCallback(async () => {
    setActivity((s) => ({ ...s, loading: true, error: '' }));
    try {
      const res = await profileService.getActivity(20);
      setActivity({ loading: false, error: '', data: res?.data || null, stale: false });
    } catch (err) {
      setActivity((s) => ({ ...s, loading: false, error: getErrorMessage(err, 'Could not load recent activity'), stale: false }));
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Activity feeds both the Activity tab and the "previous sign-in" on Security.
  useEffect(() => {
    if ((tab === 'activity' || tab === 'security') && activity.stale && !activity.loading) loadActivity();
  }, [tab, activity.stale, activity.loading, loadActivity]);

  // ── Navigation ────────────────────────────────────────────
  const applyTab = useCallback(
    (nextTab, field = null) => {
      const params = new URLSearchParams(searchParams);
      if (nextTab === 'overview') params.delete('tab');
      else params.set('tab', nextTab);
      if (field) params.set('field', field);
      else params.delete('field');
      setSearchParams(params, { replace: false });
    },
    [searchParams, setSearchParams]
  );

  const goToTab = (nextTab, field = null) => {
    if (nextTab === tab && !field) return;
    if (dirty && tab === 'edit' && nextTab !== 'edit') {
      setPendingNav({ tab: nextTab, field });
      return;
    }
    applyTab(nextTab, field);
  };

  // Unsaved-changes guard: browser unload + in-app links (sidebar, navbar, deep links).
  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    const onClickCapture = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const to = `${url.pathname}${url.search}${url.hash}`;
      if (to === `${location.pathname}${location.search}${location.hash}`) return;
      e.preventDefault();
      e.stopPropagation();
      setPendingNav({ to });
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClickCapture, true);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClickCapture, true);
    };
  }, [dirty, location.pathname, location.search, location.hash]);

  const confirmDiscard = () => {
    const nav = pendingNav;
    setPendingNav(null);
    setDirty(false);
    if (!nav) return;
    if (nav.to) navigate(nav.to);
    else applyTab(nav.tab, nav.field);
  };

  const onTabKeyDown = (e) => {
    const idx = TAB_IDS.indexOf(tab);
    let next = null;
    if (e.key === 'ArrowRight') next = TAB_IDS[(idx + 1) % TAB_IDS.length];
    if (e.key === 'ArrowLeft') next = TAB_IDS[(idx - 1 + TAB_IDS.length) % TAB_IDS.length];
    if (e.key === 'Home') next = TAB_IDS[0];
    if (e.key === 'End') next = TAB_IDS[TAB_IDS.length - 1];
    if (next) {
      e.preventDefault();
      goToTab(next);
      tabRefs.current[next]?.focus();
    }
  };

  // ── Actions from tabs ─────────────────────────────────────
  const onSaved = useCallback(
    (user) => {
      setProfileState((s) => ({ ...s, profile: user }));
      updateUser({
        name: user.name,
        phone: user.phone,
        department: user.department,
        profilePhoto: user.profilePhoto,
        profileImage: user.profilePhoto,
      });
      setActivity((s) => ({ ...s, stale: true }));
    },
    [updateUser]
  );

  const onPasswordChanged = useCallback(
    (tokens) => {
      if (tokens?.token) setTokens(tokens);
      setActivity((s) => ({ ...s, stale: true }));
    },
    [setTokens]
  );

  // Server already revoked every token (this one too): just clear the local session.
  const onSignedOutEverywhere = useCallback(() => {
    authStorage.clear();
    dispatch(sessionCleared());
    navigate('/login', { replace: true });
  }, [dispatch, navigate]);

  const { profile, loading, error } = profileState;
  const completeness = useMemo(() => (profile ? getCompleteness(profile) : { percent: 0, missing: [], total: 0 }), [profile]);

  if (loading && !profile) return <ProfileSkeleton />;

  if (error && !profile) {
    return (
      <Card className="max-w-lg mx-auto mt-10">
        <CardContent className="py-10 flex flex-col items-center text-center gap-3">
          <span className="p-3 rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <AlertTriangle className="w-7 h-7" />
          </span>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">We couldn't load your profile</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{error}</p>
          <Button leftIcon={RefreshCw} onClick={loadProfile}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!profile) return null;

  return (
    <div className="space-y-5 animate-fade-in">
      <ProfileHeader profile={profile} completeness={completeness} onEdit={() => goToTab('edit')} />

      {/* Tabs (synced to ?tab=) */}
      <div className="sticky top-0 z-10 -mx-1 px-1 py-1 bg-[var(--app-bg)]/85 backdrop-blur supports-[backdrop-filter]:bg-[var(--app-bg)]/70">
        <div
          role="tablist"
          aria-label="Profile sections"
          className="flex gap-1 overflow-x-auto p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm w-full sm:w-fit [scrollbar-width:none]"
        >
          {PROFILE_TABS.map((t) => {
            const Icon = TAB_ICONS[t.id];
            const selected = t.id === tab;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[t.id] = el;
                }}
                type="button"
                role="tab"
                id={`profile-tab-${t.id}`}
                aria-selected={selected}
                aria-controls={`profile-panel-${t.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => goToTab(t.id)}
                onKeyDown={onTabKeyDown}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/60 ${
                  selected
                    ? 'bg-primary-600 text-white shadow-sm shadow-primary-600/30 dark:bg-primary-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
                {t.id === 'edit' && dirty && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" aria-label="unsaved changes" />}
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel" id={`profile-panel-${tab}`} aria-labelledby={`profile-tab-${tab}`}>
        {tab === 'overview' && <OverviewTab profile={profile} completeness={completeness} onEditField={(field) => goToTab('edit', field)} />}
        {tab === 'edit' && <EditProfileTab profile={profile} focusField={focusField} onSaved={onSaved} onDirtyChange={setDirty} />}
        {tab === 'security' && (
          <SecurityTab
            profile={profile}
            lastLoginInfo={activity.data}
            onPasswordChanged={onPasswordChanged}
            onSignedOutEverywhere={onSignedOutEverywhere}
          />
        )}
        {tab === 'permissions' && <PermissionsTab profile={profile} />}
        {tab === 'activity' && <ActivityTab state={activity} onRetry={loadActivity} />}
      </div>

      <ConfirmationDialog
        isOpen={Boolean(pendingNav)}
        onClose={() => setPendingNav(null)}
        onConfirm={confirmDiscard}
        isDanger
        title="Discard unsaved changes?"
        message="You have edits on your profile that haven't been saved. If you leave now they will be lost."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
      />
    </div>
  );
};

export default ProfilePage;
