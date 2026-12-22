import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link, Navigate, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import useAuth from '@/hooks/useAuth';
import { clearAuthError } from '@/store/slices/authSlice';
import {
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  CalendarClock,
  Pill,
  ShieldCheck,
  ArrowUpCircle,
} from 'lucide-react';
import { showToast } from '@/utils/toastUtility';
import { Button } from '@/components/ui/Button';
import { ThemeMenu } from '@/components/layout/ThemeMenu';
import { APP_CONFIG } from '@/constants';
import { BrandLogo, BrandWordmark } from '@/components/common/BrandLogo';

const REMEMBER_KEY = 'login.rememberedEmail';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const loginUserFulfilled = (result) => result?.meta?.requestStatus === 'fulfilled';

const HIGHLIGHTS = [
  { icon: CalendarClock, title: 'Live OPD queue', text: 'Appointments, tokens and consultations in one flow.' },
  { icon: Pill, title: 'Pharmacy & billing', text: 'FIFO stock, GST invoices, returns and payments.' },
  { icon: ShieldCheck, title: 'Role-based access', text: 'Each team member sees only what their role allows.' },
];

/** Animated ECG trace for the brand panel (static when the user prefers reduced motion). */
const HeartbeatLine = () => (
  <svg viewBox="0 0 600 120" className="w-full h-24 text-white/70" fill="none" aria-hidden="true">
    <path
      className="ecg-trace"
      d="M0 60 H170 L190 60 L205 30 L220 92 L238 14 L256 104 L272 60 H330 L345 48 L360 60 H600"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const inputBase =
  'block w-full rounded-xl border bg-white dark:bg-slate-900/80 pl-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors focus:outline-none focus:ring-4 focus:ring-primary-500/15 focus:border-primary-500 disabled:opacity-60';

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { login, isLoading, isAuthenticated, error, user } = useAuth();

  const rememberedEmail = typeof window !== 'undefined' ? localStorage.getItem(REMEMBER_KEY) || '' : '';
  const [email, setEmail] = useState(rememberedEmail);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(Boolean(rememberedEmail));
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  // Where to go after signing in: back to the page that asked for login, otherwise the
  // role's start page (doctors start on their consultation list; others on the dashboard).
  const ROLE_HOME = { Doctor: { path: '/consultations', permission: 'consultations.view' } };
  const landingFor = (u) => {
    const from = location.state?.from?.pathname;
    if (from && from !== '/') return from;
    const home = ROLE_HOME[u?.role];
    const perms = Array.isArray(u?.permissions) ? u.permissions : [];
    if (home && (perms.includes('*') || perms.includes(home.permission))) return home.path;
    return '/';
  };
  const redirectTo = landingFor(user);

  // Clear any stale error from a previous attempt; focus the first empty field.
  useEffect(() => {
    dispatch(clearAuthError());
    (rememberedEmail ? passwordRef : emailRef).current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emailError = touched.email && !EMAIL_RE.test(email.trim()) ? 'Enter a valid email address' : '';
  const passwordError = touched.password && !password ? 'Enter your password' : '';

  const onFieldChange = (setter) => (e) => {
    setter(e.target.value);
    if (error) dispatch(clearAuthError());
  };

  const detectCapsLock = (e) => {
    if (typeof e.getModifierState === 'function') setCapsLock(e.getModifierState('CapsLock'));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!EMAIL_RE.test(email.trim()) || !password) return;

    const result = await login({ email: email.trim(), password });
    if (loginUserFulfilled(result)) {
      if (remember) localStorage.setItem(REMEMBER_KEY, email.trim());
      else localStorage.removeItem(REMEMBER_KEY);
      showToast.success(`Welcome back, ${result.payload.user?.name || 'user'}!`);
      navigate(landingFor(result.payload.user), { replace: true });
    } else {
      // The error is shown inline (below); keep the password field ready for another try.
      // Reset the password's "touched" state so only the server message shows, not a
      // second "Enter your password" error on the field we just cleared.
      setPassword('');
      setTouched((t) => ({ ...t, password: false }));
      passwordRef.current?.focus();
    }
  };

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* ───────────── Brand panel (large screens) ───────────── */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden p-12 text-white bg-gradient-to-br from-primary-700 via-primary-800 to-accent-900 dark:from-primary-900 dark:via-slate-900 dark:to-accent-950">
        {/* soft light + grid texture */}
        <div className="absolute -top-32 -left-24 w-[32rem] h-[32rem] rounded-full bg-primary-400/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -right-24 w-[30rem] h-[30rem] rounded-full bg-accent-500/25 blur-3xl pointer-events-none" />
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        <div className="relative flex items-center gap-3">
          <BrandLogo className="w-14 h-14 drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]" />
          <BrandWordmark tone="light" size="lg" />
        </div>

        <div className="relative space-y-8 max-w-lg">
          <div className="space-y-4">
            <h2 className="text-4xl xl:text-[2.75rem] font-extrabold tracking-tight leading-[1.1]">
              Every patient, prescription and payment — in one place.
            </h2>
            <p className="text-sm text-white/75 leading-relaxed">
              Run the front desk, consultation rooms, pharmacy and accounts from a single, secure system built for
              small hospitals.
            </p>
          </div>

          <HeartbeatLine />

          <ul className="space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="shrink-0 p-2 rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Icon className="w-4.5 h-4.5" />
                </span>
                <span>
                  <span className="block text-sm font-bold">{title}</span>
                  <span className="block text-xs text-white/70 mt-0.5">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[11px] text-white/55">© {year} {APP_CONFIG.name}. Authorised staff only.</p>
      </aside>

      {/* ───────────── Sign-in panel ───────────── */}
      <main className="relative flex flex-col min-h-screen overflow-hidden">
        {/* subtle background glow (mostly visible on small screens) */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] rounded-full bg-primary-400/20 dark:bg-primary-600/15 blur-3xl pointer-events-none lg:opacity-40" />

        <div className="relative flex items-center justify-between p-4 sm:p-6">
          {/* compact brand for small screens */}
          <div className="flex items-center gap-2.5 lg:invisible">
            <BrandLogo className="w-10 h-10" />
            <BrandWordmark />
          </div>
          <ThemeMenu />
        </div>

        <div className="relative flex-1 flex items-center justify-center px-4 sm:px-8 pb-10">
          <div className="w-full max-w-sm animate-fade-in">
            <div className="mb-8">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Welcome back</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                Sign in with your hospital account to continue.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 text-xs font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Email */}
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    ref={emailRef}
                    id="login-email"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    value={email}
                    onChange={onFieldChange(setEmail)}
                    onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                    placeholder="you@hospital.com"
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={emailError ? 'login-email-error' : undefined}
                    disabled={isLoading}
                    className={`${inputBase} pr-3.5 ${
                      emailError ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : 'border-slate-300 dark:border-slate-700'
                    }`}
                  />
                </div>
                {emailError && (
                  <p id="login-email-error" className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                    {emailError}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    ref={passwordRef}
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={onFieldChange(setPassword)}
                    onKeyDown={detectCapsLock}
                    onKeyUp={detectCapsLock}
                    onBlur={() => {
                      setTouched((t) => ({ ...t, password: true }));
                      setCapsLock(false);
                    }}
                    placeholder="Enter your password"
                    aria-invalid={Boolean(passwordError)}
                    aria-describedby={passwordError ? 'login-password-error' : capsLock ? 'login-caps' : undefined}
                    disabled={isLoading}
                    className={`${inputBase} pr-11 ${
                      passwordError ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : 'border-slate-300 dark:border-slate-700'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {passwordError ? (
                  <p id="login-password-error" className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                    {passwordError}
                  </p>
                ) : (
                  capsLock && (
                    <p id="login-caps" className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 font-medium">
                      <ArrowUpCircle className="w-3.5 h-3.5" /> Caps Lock is on
                    </p>
                  )
                )}
              </div>

              {/* Remember email */}
              <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400 select-none cursor-pointer w-fit">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-primary-600 cursor-pointer"
                />
                Remember my email on this device
              </label>

              <Button type="submit" isLoading={isLoading} rightIcon={isLoading ? undefined : ArrowRight} className="w-full py-3 rounded-xl text-sm font-bold">
                {isLoading ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>

            <div className="mt-8 flex items-start gap-2.5 p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
              <ShieldCheck className="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0 mt-px" />
              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                For authorised hospital staff only. Sessions are protected and every action is recorded in the audit log.
                Don&apos;t have an account? Ask your administrator.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
