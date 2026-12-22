import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, Check, Eye, EyeOff, KeyRound, LogOut, MonitorSmartphone, ShieldCheck, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';
import { formatDate } from '@/utils/dateFormatter';
import { profileService } from '../services/profileService';
import { passwordRules, passwordStrength, timeAgo } from '../profileUtils';

const inputBase =
  'block w-full rounded-lg border bg-white dark:bg-slate-900 pl-3.5 pr-11 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60';

/** Password input with show/hide toggle and caps-lock hint (same pattern as LoginPage). */
const PasswordField = ({ id, label, value, onChange, autoComplete, error, disabled, describedBy }) => {
  const [show, setShow] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const detectCaps = (e) => {
    if (typeof e.getModifierState === 'function') setCapsLock(e.getModifierState('CapsLock'));
  };
  const errorId = `${id}-error`;
  const capsId = `${id}-caps`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={detectCaps}
          onKeyUp={detectCaps}
          onBlur={() => setCapsLock(false)}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={[error ? errorId : null, capsLock ? capsId : null, describedBy].filter(Boolean).join(' ') || undefined}
          className={`${inputBase} ${error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : 'border-slate-300 dark:border-slate-700'}`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={show}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50 cursor-pointer"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error ? (
        <p id={errorId} className="text-xs text-rose-600 dark:text-rose-400 font-medium">
          {error}
        </p>
      ) : (
        capsLock && (
          <p id={capsId} className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 font-medium">
            <ArrowUpCircle className="w-3.5 h-3.5" /> Caps Lock is on
          </p>
        )
      )}
    </div>
  );
};

const EMPTY = { current: '', next: '', confirm: '' };

export const SecurityTab = ({ profile, lastLoginInfo, onPasswordChanged, onSignedOutEverywhere }) => {
  const [form, setForm] = useState(EMPTY);
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const rules = useMemo(
    () => passwordRules(form.next, { email: profile.email, currentPassword: form.current }),
    [form, profile.email]
  );
  const strength = passwordStrength(form.next);
  const allRulesOk = rules.every((r) => r.ok);
  const mismatch = form.confirm && form.next !== form.confirm;

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (serverError[key]) setServerError((e) => ({ ...e, [key]: '' }));
  };

  const errors = {
    current: serverError.current || (touched && !form.current ? 'Enter your current password' : ''),
    next: serverError.next || (touched && form.next && !allRulesOk ? 'Meet every requirement below' : touched && !form.next ? 'Enter a new password' : ''),
    confirm: mismatch ? 'Passwords do not match' : touched && !form.confirm ? 'Re-enter the new password' : '',
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!form.current || !form.next || !allRulesOk || form.next !== form.confirm) return;
    setSaving(true);
    try {
      const res = await profileService.changePassword({ currentPassword: form.current, newPassword: form.next });
      onPasswordChanged(res?.data || {});
      setForm(EMPTY);
      setTouched(false);
      showToast.success('Password changed — other devices signed out');
    } catch (err) {
      const fieldErrors = err?.response?.data?.errors || [];
      const cur = fieldErrors.find((f) => f.field === 'currentPassword');
      const nxt = fieldErrors.find((f) => f.field === 'newPassword');
      const msg = getErrorMessage(err, 'Could not change password');
      setServerError({ current: cur ? cur.message : '', next: nxt ? msg : '' });
      if (!cur && !nxt) showToast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const signOutEverywhere = async () => {
    setSigningOut(true);
    try {
      await profileService.logoutAll();
      showToast.success('Signed out of all devices');
    } catch (err) {
      showToast.error(getErrorMessage(err, 'Could not sign out of all devices'));
      setSigningOut(false);
      return;
    }
    setConfirmOpen(false);
    onSignedOutEverywhere();
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
      <Card className="xl:col-span-2 hover:shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <CardTitle>Change password</CardTitle>
              <CardDescription>You stay signed in here; every other device is signed out.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              {/* hidden username helps password managers associate the change */}
              <input type="text" name="username" autoComplete="username" value={profile.email} readOnly hidden />
              <PasswordField id="pw-current" label="Current password" value={form.current} onChange={set('current')} autoComplete="current-password" error={errors.current} disabled={saving} />
              <PasswordField id="pw-new" label="New password" value={form.next} onChange={set('next')} autoComplete="new-password" error={errors.next} disabled={saving} describedBy="pw-rules" />
              <PasswordField id="pw-confirm" label="Confirm new password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" error={errors.confirm} disabled={saving} />
              <Button type="submit" isLoading={saving} leftIcon={ShieldCheck} className="w-full sm:w-auto">
                Update password
              </Button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-4 space-y-4 h-fit">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-600 dark:text-slate-400">Strength</span>
                  <span className="text-slate-900 dark:text-slate-100" data-testid="pw-strength">{strength.label}</span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((i) => (
                    <span key={i} className={`h-1.5 rounded-full transition-colors ${i <= strength.score ? strength.color : 'bg-slate-200 dark:bg-slate-800'}`} />
                  ))}
                </div>
              </div>
              <ul id="pw-rules" className="space-y-1.5" aria-label="Password requirements">
                {rules.map((r) => (
                  <li key={r.id} className={`flex items-center gap-2 text-xs ${r.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    <span
                      className={`flex items-center justify-center w-4 h-4 rounded-full shrink-0 ${
                        r.ok ? 'bg-emerald-100 dark:bg-emerald-950/70' : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    >
                      {r.ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                    </span>
                    <span>{r.label}</span>
                    <span className="sr-only">{r.ok ? '(met)' : '(not met)'}</span>
                  </li>
                ))}
              </ul>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-5">
        <Card className="hover:shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 rounded-lg bg-accent-50 text-accent-600 dark:bg-accent-950/60 dark:text-accent-400">
                <MonitorSmartphone className="w-4 h-4" />
              </span>
              <CardTitle className="text-sm">Sessions</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="text-xs space-y-2">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">This sign-in</dt>
                <dd className="text-right text-slate-900 dark:text-slate-100 font-medium">
                  {profile.lastLogin ? `${timeAgo(profile.lastLogin)}` : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Previous sign-in</dt>
                <dd className="text-right text-slate-900 dark:text-slate-100 font-medium">
                  {lastLoginInfo?.previousLogin?.at ? formatDate(lastLoginInfo.previousLogin.at, 'datetime') : '—'}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lost a device or signed in on a shared computer? Sign out everywhere, including this browser.
            </p>
            <Button variant="danger" size="sm" leftIcon={LogOut} onClick={() => setConfirmOpen(true)} className="w-full">
              Sign out of all devices
            </Button>
          </CardContent>
        </Card>
      </div>

      <ConfirmationDialog
        isOpen={confirmOpen}
        onClose={() => !signingOut && setConfirmOpen(false)}
        onConfirm={signOutEverywhere}
        isDanger
        isLoading={signingOut}
        title="Sign out of all devices?"
        message="Every session for your account — including this one — will end immediately. You'll need to sign in again."
        confirmLabel="Sign out everywhere"
      />
    </div>
  );
};

export default SecurityTab;
