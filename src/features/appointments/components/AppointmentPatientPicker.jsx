import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  UserPlus,
  UserCheck,
  AlertTriangle,
  CalendarClock,
  History,
  Loader2,
  X,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { FieldLabel } from '@/components/ui/FieldLabel';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import patientService from '@/features/patients/services/patientService';
import { usePatientHistory, histDate, relativeDay } from '@/features/patients/components/PatientHistoryTimeline';
import { PatientHistoryModal } from '@/features/patients/components/PatientHistoryModal';
import { errorText } from '@/features/patients/utils/listHelpers';
import { hasRealAllergies } from '@/features/patients/utils/patientHelpers';

const nameOf = (p) => (p ? p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() : '');
const initialsOf = (p) =>
  nameOf(p)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?';
const metaOf = (p) => [p.patientId, p.gender, p.age || p.age === 0 ? `${p.age} yrs` : null].filter(Boolean).join(' · ');

const BLOOD_GROUPS = ['Unknown', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const PHONE_RX = /^\+?[0-9][0-9\s-]{6,14}$/;

/** Turn what was typed in the search box into a head start for the registration form. */
const prefillFrom = (q) => {
  const t = String(q || '').trim();
  if (!t) return {};
  if (/^[+\d][\d\s-]*$/.test(t)) return { phone: t.replace(/\s+/g, '') };
  if (/^PAT-/i.test(t)) return {};
  const [first, ...rest] = t.split(/\s+/);
  const cap = (w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : '');
  return { firstName: cap(first), lastName: rest.map(cap).join(' ') };
};

const EMPTY_FORM = { firstName: '', lastName: '', phone: '', gender: '', age: '', bloodGroup: 'Unknown', allergies: '' };

/* ------------------------------------------------------------------ *
 * Inline quick registration
 * ------------------------------------------------------------------ */
const QuickRegister = ({ initial, onCancel, onRegistered, onUseExisting }) => {
  const [form, setForm] = useState({ ...EMPTY_FORM, ...initial });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [duplicate, setDuplicate] = useState(null);
  const firstRef = useRef(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => firstRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, []);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
    if (k === 'firstName' || k === 'phone') setDuplicate(null);
  };

  const validate = () => {
    const er = {};
    if (!form.firstName.trim()) er.firstName = 'First name is required';
    if (!form.phone.trim()) er.phone = 'Mobile number is required';
    else if (!PHONE_RX.test(form.phone.trim())) er.phone = 'Enter a valid mobile number';
    if (!form.gender) er.gender = 'Select gender';
    if (form.age === '' || form.age === null) er.age = 'Age is required';
    else if (!/^\d{1,3}$/.test(String(form.age)) || Number(form.age) > 130) er.age = 'Enter age in years (0-130)';
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const submit = async (force = false) => {
    if (!validate()) return;
    setBusy(true);
    setServerError('');
    try {
      const res = await patientService.createPatient({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim(),
        gender: form.gender,
        age: Number(form.age),
        bloodGroup: form.bloodGroup,
        allergies: form.allergies.trim(),
        status: 'Active',
        ...(force ? { forceCreate: true } : {}),
      });
      if (res?.data?._id) onRegistered(res.data);
      else setServerError(res?.message || 'Could not register patient');
    } catch (err) {
      const body = err?.response?.data;
      if (err?.response?.status === 409 && body?.isDuplicateWarning && body.existingPatient) {
        setDuplicate(body.existingPatient);
      } else {
        setServerError(errorText(err, 'Could not register patient'));
      }
    } finally {
      setBusy(false);
    }
  };

  // Enter inside the mini form registers (it must not submit the appointment form).
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
      e.preventDefault();
      submit(false);
    }
  };

  return (
    <div className="rounded-xl border border-primary-200 dark:border-primary-900 bg-primary-50/40 dark:bg-primary-950/20 p-3.5 space-y-3 animate-fade-in" onKeyDown={onKeyDown}>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[13px] font-bold text-slate-900 dark:text-slate-100">
          <UserPlus className="w-4 h-4 text-primary-600 dark:text-primary-400" aria-hidden="true" />
          Register new patient
        </p>
        <button type="button" onClick={onCancel} className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer">
          Back to search
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input ref={firstRef} label="First Name *" value={form.firstName} onChange={set('firstName')} error={errors.firstName} placeholder="e.g. Ananya" autoComplete="off" />
        <Input label="Last Name" value={form.lastName} onChange={set('lastName')} placeholder="e.g. Rao" autoComplete="off" />
        <Input label="Mobile Number *" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="9876543210" inputMode="tel" autoComplete="off" />
        <Select
          label="Gender *"
          value={form.gender}
          onChange={set('gender')}
          error={errors.gender}
          placeholder="Select gender"
          options={[
            { value: 'Female', label: 'Female' },
            { value: 'Male', label: 'Male' },
            { value: 'Other', label: 'Other' },
          ]}
        />
        <Input label="Age (years) *" value={form.age} onChange={set('age')} error={errors.age} inputMode="numeric" placeholder="e.g. 32" autoComplete="off" />
        <Select label="Blood Group" value={form.bloodGroup} onChange={set('bloodGroup')} options={BLOOD_GROUPS.map((b) => ({ value: b, label: b }))} />
      </div>
      <Input label="Known Allergies" value={form.allergies} onChange={set('allergies')} placeholder="e.g. Penicillin (leave blank if none)" autoComplete="off" />

      {duplicate && (
        <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-2" role="alert">
          <p className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <b>Already registered:</b> {nameOf(duplicate)} ({duplicate.patientId}) with mobile {duplicate.phone}. This looks like a returning
              patient — use the existing record so their history stays in one place.
            </span>
          </p>
          <div className="flex flex-wrap gap-2 pl-6">
            <Button size="sm" onClick={() => onUseExisting(duplicate)} leftIcon={UserCheck}>
              Use existing patient
            </Button>
            <Button size="sm" variant="outline" onClick={() => submit(true)} isLoading={busy}>
              Different person — register anyway
            </Button>
          </div>
        </div>
      )}

      {serverError && <p className="text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">{serverError}</p>}

      {!duplicate && (
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button size="sm" variant="outline" onClick={onCancel} isDisabled={busy}>
            Cancel
          </Button>
          <Button size="sm" onClick={() => submit(false)} isLoading={busy} leftIcon={UserPlus}>
            Register &amp; select patient
          </Button>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ *
 * Selected patient summary (auto-filled details + history at a glance)
 * ------------------------------------------------------------------ */
const SelectedPatientCard = ({ patient, justRegistered, history, onChange, locked, onViewHistory }) => {
  const h = history.data;
  const p = { ...patient, ...(h?.patient || {}) };
  const stats = h?.stats;
  const returning = stats?.isReturning;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="flex items-start gap-3 p-3.5">
        <div className="w-11 h-11 shrink-0 rounded-full bg-primary-600 text-white font-bold text-sm flex items-center justify-center">{initialsOf(p)}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{nameOf(p)}</p>
            {justRegistered ? (
              <span className="rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 ring-1 ring-sky-200 dark:ring-sky-900 px-1.5 py-0.5 text-[10.5px] font-bold">
                Newly registered
              </span>
            ) : history.status === 'loading' && !h ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" aria-label="Loading history" />
            ) : stats ? (
              returning ? (
                <span className="rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-200 dark:ring-emerald-900 px-1.5 py-0.5 text-[10.5px] font-bold">
                  Returning patient · {stats.completedVisits} visit{stats.completedVisits === 1 ? '' : 's'}
                </span>
              ) : (
                <span className="rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-1.5 py-0.5 text-[10.5px] font-bold">First visit</span>
              )
            ) : null}
          </div>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">{metaOf(p)}</p>
          <p className="text-[11.5px] text-slate-600 dark:text-slate-300 mt-0.5">
            {[p.phone, p.bloodGroup && p.bloodGroup !== 'Unknown' ? `Blood ${p.bloodGroup}` : null].filter(Boolean).join(' · ')}
          </p>
        </div>
        {!locked && (
          <button
            type="button"
            onClick={onChange}
            className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-primary-700 dark:text-primary-300 hover:underline cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Change
          </button>
        )}
      </div>

      {(hasRealAllergies(p.allergies) || h?.upcoming || (h?.billing && Number(h.billing.outstanding) > 0)) && (
        <div className="px-3.5 pb-3 space-y-1.5">
          {hasRealAllergies(p.allergies) && (
            <p className="flex items-start gap-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 px-2.5 py-1.5 text-[11.5px]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span><b>Allergies:</b> {p.allergies}</span>
            </p>
          )}
          {h?.upcoming && (
            <p className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 px-2.5 py-1.5 text-[11.5px]">
              <CalendarClock className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <b>Already booked:</b> {histDate(h.upcoming.date)} ({relativeDay(h.upcoming.date)}) at {h.upcoming.time} with {h.upcoming.doctor?.name || '—'}
                {h.upcoming.tokenNumber ? `, token #${h.upcoming.tokenNumber}` : ''} — avoid booking twice.
              </span>
            </p>
          )}
          {h?.billing && Number(h.billing.outstanding) > 0 && (
            <p className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 px-2.5 py-1.5 text-[11.5px]">
              <Wallet className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span><b>Pending dues:</b> ₹{Number(h.billing.outstanding).toLocaleString('en-IN')} from earlier bills.</span>
            </p>
          )}
        </div>
      )}

      {history.status === 'error' && (
        <div className="px-3.5 pb-3 flex items-center gap-2 text-[11.5px] text-rose-600 dark:text-rose-400">
          {history.error}
          <button type="button" onClick={history.reload} className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer">
            <RefreshCw className="w-3 h-3" aria-hidden="true" /> Retry
          </button>
        </div>
      )}

      {h && returning && (
        <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11.5px] text-slate-700 dark:text-slate-200 min-w-0">
            {h.lastVisit ? (
              <>
                <span className="text-slate-500 dark:text-slate-400">Last visit </span>
                <b>{histDate(h.lastVisit.date)}</b>
                <span className="text-slate-500 dark:text-slate-400"> ({relativeDay(h.lastVisit.date)}) with </span>
                <b>{h.lastVisit.doctor?.name || '—'}</b>
                {h.lastVisit.diagnosis && <span className="text-slate-600 dark:text-slate-300"> · {h.lastVisit.diagnosis}</span>}
                {h.lastVisit.followUp?.date && (
                  <span className="block text-amber-800 dark:text-amber-300">Follow-up was advised for {histDate(h.lastVisit.followUp.date)}</span>
                )}
              </>
            ) : (
              <span>{stats.completedVisits} earlier visit{stats.completedVisits === 1 ? '' : 's'}</span>
            )}
          </div>
          <Button size="sm" variant="outline" onClick={onViewHistory} leftIcon={History}>
            Full history
          </Button>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ *
 * Picker
 * ------------------------------------------------------------------ */
export const AppointmentPatientPicker = ({ patient, onSelect, onClear, onHistory, locked = false, canCreate = false, error }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState('');
  const [active, setActive] = useState(-1);
  const [registerSeed, setRegisterSeed] = useState(null);
  const [justRegisteredId, setJustRegisteredId] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const listId = 'appt-patient-results';

  const history = usePatientHistory(patient?._id, { enabled: Boolean(patient?._id), summary: true });

  // Tell the form what we learned (returning patient? last doctor?) once per patient.
  const reported = useRef(null);
  useEffect(() => {
    if (history.data && patient?._id && reported.current !== patient._id && history.data.patient?._id === patient._id) {
      reported.current = patient._id;
      onHistory?.(history.data, { justRegistered: justRegisteredId === patient._id });
    }
  }, [history.data, patient?._id, onHistory, justRegisteredId]);

  // Debounced search; ignores stale responses.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearched('');
      setSearching(false);
      return undefined;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const response = await patientService.searchPatients(q);
        if (cancelled) return;
        setResults(Array.isArray(response?.data) ? response.data : []);
        setActive(-1);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) {
          setSearching(false);
          setSearched(q);
        }
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const choose = (p, { registered = false } = {}) => {
    reported.current = null;
    setJustRegisteredId(registered ? p._id : null);
    setRegisterSeed(null);
    setQuery('');
    setResults([]);
    onSelect(p);
  };

  const onKeyDown = (e) => {
    if (!results.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      choose(results[active]);
    }
  };

  const noMatch = !searching && searched && searched === query.trim() && results.length === 0;
  const seed = useMemo(() => prefillFrom(query), [query]);

  if (patient) {
    return (
      <div className="space-y-1.5">
        <FieldLabel>Patient *</FieldLabel>
        <SelectedPatientCard
          patient={patient}
          justRegistered={justRegisteredId === patient._id}
          history={history}
          locked={locked}
          onChange={() => {
            reported.current = null;
            setJustRegisteredId(null);
            onClear();
          }}
          onViewHistory={() => setShowHistory(true)}
        />
        <PatientHistoryModal isOpen={showHistory} onClose={() => setShowHistory(false)} patient={patient} />
      </div>
    );
  }

  if (registerSeed) {
    return (
      <div className="space-y-1.5">
        <FieldLabel>Patient *</FieldLabel>
        <QuickRegister
          initial={registerSeed}
          onCancel={() => setRegisterSeed(null)}
          onRegistered={(p) => choose(p, { registered: true })}
          onUseExisting={(p) => choose(p)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <FieldLabel>Patient *</FieldLabel>
      <p className="text-[11.5px] text-slate-500 dark:text-slate-400 -mt-0.5">
        Search first — most visitors are already registered.{canCreate ? ' First time here? Use New Patient.' : ''}
      </p>
      <div className="flex items-start gap-2">
      <div className="relative flex-1 min-w-0">
        <Input
          placeholder="Name, mobile number or PAT-000001…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          leftIcon={searching ? Loader2 : Search}
          error={error}
          autoComplete="off"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        />

        {(results.length > 0 || noMatch) && (
          <div
            id={listId}
            role="listbox"
            className="absolute top-full left-0 right-0 mt-1 z-50 max-h-72 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl"
          >
            {results.map((p, i) => (
              <button
                key={p._id}
                id={`${listId}-${i}`}
                type="button"
                role="option"
                aria-selected={active === i}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(p)}
                className={`w-full text-left px-3 py-2.5 flex items-center gap-3 border-b last:border-0 border-slate-100 dark:border-slate-800 cursor-pointer ${
                  active === i ? 'bg-primary-50 dark:bg-slate-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="w-8 h-8 shrink-0 rounded-full bg-primary-100 dark:bg-primary-950 text-primary-800 dark:text-primary-200 text-[11px] font-bold flex items-center justify-center">
                  {initialsOf(p)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-semibold text-slate-900 dark:text-slate-100 truncate">{nameOf(p)}</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">{metaOf(p)}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[11.5px] font-mono text-slate-700 dark:text-slate-200">{p.phone}</span>
                  <span className={`block text-[10.5px] font-semibold ${p.visits ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-400'}`}>
                    {p.visits ? `${p.visits} visit${p.visits === 1 ? '' : 's'} · last ${histDate(p.lastVisit)}` : 'No visits yet'}
                  </span>
                </span>
              </button>
            ))}
            {noMatch && (
              <div className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
                <span>No registered patient matches “{searched}”.</span>
                {canCreate && (
                  <Button size="sm" onClick={() => setRegisterSeed(seed)} leftIcon={UserPlus}>
                    Register new patient
                  </Button>
                )}
              </div>
            )}
            {results.length > 0 && canCreate && (
              <button
                type="button"
                onClick={() => setRegisterSeed(seed)}
                className="w-full px-3 py-2 text-left text-xs font-semibold text-primary-700 dark:text-primary-300 bg-slate-50/80 dark:bg-slate-800/40 hover:underline cursor-pointer"
              >
                Not in the list? Register “{query.trim()}” as a new patient
              </button>
            )}
          </div>
        )}
      </div>

        {/* Highlighted action for first-time visitors */}
        {canCreate && (
          <button
            type="button"
            onClick={() => setRegisterSeed(seed)}
            title="Register a first-time patient without leaving this form"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 h-[38px] px-3.5 rounded-lg bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-400 text-white dark:text-slate-950 text-sm font-semibold shadow-sm shadow-primary-600/25 ring-2 ring-primary-200 dark:ring-primary-900 focus:outline-none focus-visible:ring-primary-500 transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span className="hidden min-[420px]:inline">New Patient</span>
            <span className="min-[420px]:hidden sr-only">New Patient</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default AppointmentPatientPicker;
