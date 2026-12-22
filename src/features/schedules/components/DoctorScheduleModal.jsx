import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CalendarOff, Plus, Trash2, Copy, AlertTriangle, RefreshCw } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { TimeSelect } from '@/components/ui/TimeSelect';
import { showToast } from '@/utils/toastUtility';
import { todayIso } from '@/utils/localDate';
import { errorText } from '@/features/patients/utils/listHelpers';
import scheduleService from '../services/scheduleService';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const PRESETS = [
  { id: 'morning', label: 'Morning 9 AM – 1 PM', shifts: [{ start: '09:00', end: '13:00', label: 'Morning OPD' }] },
  {
    id: 'both',
    label: 'Morning + Evening (5 – 8 PM)',
    shifts: [
      { start: '09:00', end: '13:00', label: 'Morning OPD' },
      { start: '17:00', end: '20:00', label: 'Evening OPD' },
    ],
  },
  { id: 'full', label: 'Full day 9 AM – 5 PM (lunch 1 – 2 PM)', shifts: [{ start: '09:00', end: '13:00', label: '' }, { start: '14:00', end: '17:00', label: '' }] },
];

const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const field =
  'h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 disabled:opacity-60';

const Tab = ({ active, onClick, icon: Icon, children }) => (
  <button
    type="button"
    role="tab"
    aria-selected={active}
    onClick={onClick}
    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
      active ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs ring-1 ring-slate-200 dark:ring-slate-700' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
    }`}
  >
    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
    {children}
  </button>
);

const Switch = ({ checked, onChange, disabled, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
      checked ? 'bg-primary-600' : 'bg-slate-300 dark:bg-slate-600'
    }`}
  >
    <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
  </button>
);

export const DoctorScheduleModal = ({ isOpen, onClose, doctorId, initialTab = 'weekly', onChanged }) => {
  const [tab, setTab] = useState(initialTab);
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [week, setWeek] = useState([]);
  const [slotMinutes, setSlotMinutes] = useState(15);
  const [cap, setCap] = useState(0);
  const [enabled, setEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ startDate: todayIso(), endDate: todayIso(), type: 'Leave', reason: '' });
  const [affected, setAffected] = useState(null);

  const load = useCallback(async () => {
    if (!doctorId) return;
    setLoadError('');
    try {
      const res = await scheduleService.getDoctorSchedule(doctorId);
      const d = res?.data;
      setData(d);
      setWeek(DAYS.map((day) => ({ day, shifts: (d.weekly.find((w) => w.day === day)?.shifts || []).map((s) => ({ ...s })) })));
      setSlotMinutes(d.slotMinutes || 15);
      setCap(d.maxPatientsPerDay || 0);
      setEnabled(d.enabled !== false);
    } catch (err) {
      setLoadError(errorText(err, 'Could not load the schedule'));
    }
  }, [doctorId]);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setAffected(null);
      setData(null);
      setLeaveForm({ startDate: todayIso(), endDate: todayIso(), type: 'Leave', reason: '' });
      load();
    }
  }, [isOpen, initialTab, load]);

  const canEdit = !!data?.canManageShifts;
  const canLeave = !!data?.canManageLeave;

  const setDay = (day, shifts) => setWeek((w) => w.map((d) => (d.day === day ? { ...d, shifts } : d)));
  const updateShift = (day, i, patch) => setDay(day, week.find((d) => d.day === day).shifts.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const applyPreset = (preset, days) => setWeek((w) => w.map((d) => (days.includes(d.day) ? { ...d, shifts: preset.shifts.map((s) => ({ ...s })) } : d)));
  const copyMonday = () => {
    const mon = week.find((d) => d.day === 'Monday').shifts;
    setWeek((w) => w.map((d) => (['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].includes(d.day) ? { ...d, shifts: mon.map((s) => ({ ...s })) } : d)));
  };

  const saveWeekly = async () => {
    for (const d of week) {
      for (const s of d.shifts) {
        if (!s.start || !s.end || s.start >= s.end) {
          showToast.error(`${d.day}: each shift needs a start time before its end time`);
          return;
        }
      }
    }
    setSaving(true);
    try {
      const res = await scheduleService.saveDoctorSchedule(doctorId, {
        weekly: week.map((d) => ({ day: d.day, shifts: d.shifts })),
        slotMinutes: Number(slotMinutes),
        maxPatientsPerDay: Number(cap) || 0,
        enabled,
      });
      showToast.success(res?.message || 'Schedule saved');
      onChanged?.();
      onClose();
    } catch (err) {
      showToast.error(errorText(err, 'Could not save the schedule'));
    } finally {
      setSaving(false);
    }
  };

  const addLeave = async () => {
    if (!leaveForm.startDate || !leaveForm.endDate) return showToast.error('Choose the leave dates');
    if (leaveForm.endDate < leaveForm.startDate) return showToast.error('End date must be on or after the start date');
    setSaving(true);
    try {
      const res = await scheduleService.addLeave(doctorId, leaveForm);
      setAffected(res?.data?.affectedAppointments || []);
      showToast.success(res?.message || 'Leave saved');
      setLeaveForm((f) => ({ ...f, reason: '' }));
      await load();
      onChanged?.();
    } catch (err) {
      showToast.error(errorText(err, 'Could not save leave'));
    } finally {
      setSaving(false);
    }
  };

  const removeLeave = async (leaveId) => {
    try {
      const res = await scheduleService.removeLeave(doctorId, leaveId);
      showToast.success(res?.message || 'Leave removed');
      await load();
      onChanged?.();
    } catch (err) {
      showToast.error(errorText(err, 'Could not remove leave'));
    }
  };

  const today = todayIso();
  const upcoming = (data?.leaves || []).filter((l) => new Date(l.endDate) >= new Date(today));
  const past = (data?.leaves || []).filter((l) => new Date(l.endDate) < new Date(today));

  return (
    <Modal
      icon={CalendarClock}
      isOpen={isOpen}
      onClose={onClose}
      title={data ? `${data.doctor.name} — schedule` : 'Doctor schedule'}
      subtitle={data ? [data.doctor.specialization || data.doctor.department, data.configured ? data.summary : 'No working hours set (bookable at any time)'].filter(Boolean).join(' · ') : ''}
      maxWidth="max-w-3xl"
      confirmDiscard={tab === 'weekly' && canEdit}
      footer={
        tab === 'weekly' && canEdit ? (
          <>
            <Button variant="outline" size="sm" onClick={onClose} isDisabled={saving}>
              Cancel
            </Button>
            <Button size="sm" onClick={saveWeekly} isLoading={saving}>
              Save schedule
            </Button>
          </>
        ) : (
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      {loadError ? (
        <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <Button size="sm" variant="outline" onClick={load} leftIcon={RefreshCw}>
            Retry
          </Button>
        </div>
      ) : !data ? (
        <div className="h-64 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
      ) : (
        <div className="space-y-4">
          <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80" role="tablist">
            <Tab active={tab === 'weekly'} onClick={() => setTab('weekly')} icon={CalendarClock}>
              Weekly shifts
            </Tab>
            <Tab active={tab === 'leave'} onClick={() => setTab('leave')} icon={CalendarOff}>
              Leave &amp; time off{upcoming.length ? ` (${upcoming.length})` : ''}
            </Tab>
          </div>

          {tab === 'weekly' && (
            <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
              {!canEdit && (
                <p className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                  View only. Weekly shifts are set by an administrator.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2.5">
                  <span>
                    <span className="block text-[13px] font-semibold text-slate-800 dark:text-slate-100">Use for bookings</span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">Off = bookable any time</span>
                  </span>
                  <Switch checked={enabled} onChange={setEnabled} disabled={!canEdit} label="Use this schedule for bookings" />
                </label>
                <label className="rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2">
                  <span className="block text-[13px] font-semibold text-slate-800 dark:text-slate-100 mb-1">Slot length</span>
                  <select className={`${field} w-full`} value={slotMinutes} onChange={(e) => setSlotMinutes(e.target.value)} disabled={!canEdit}>
                    {[10, 15, 20, 30, 45, 60].map((m) => (
                      <option key={m} value={m}>
                        {m} minutes
                      </option>
                    ))}
                  </select>
                </label>
                <label className="rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2">
                  <span className="block text-[13px] font-semibold text-slate-800 dark:text-slate-100 mb-1">Max patients / day</span>
                  <input type="number" min="0" max="500" className={`${field} w-full`} value={cap} onChange={(e) => setCap(e.target.value)} disabled={!canEdit} placeholder="0 = no limit" />
                </label>
              </div>

              {canEdit && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Quick fill Mon–Sat:</span>
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p, ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])}
                      className="rounded-full border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                  <button type="button" onClick={copyMonday} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-primary-700 dark:text-primary-300 hover:underline cursor-pointer">
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Copy Monday to Tue–Sat
                  </button>
                </div>
              )}

              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                {week.map((d) => {
                  const working = d.shifts.length > 0;
                  return (
                    <div key={d.day} className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 px-3 py-2.5">
                      <div className="flex items-center gap-2.5 sm:w-40 shrink-0 pt-1">
                        <Switch
                          checked={working}
                          disabled={!canEdit}
                          label={`${d.day} working`}
                          onChange={(on) => setDay(d.day, on ? [{ start: '09:00', end: '13:00', label: '' }] : [])}
                        />
                        <span className={`text-sm font-semibold ${working ? 'text-slate-900 dark:text-slate-100' : 'text-slate-400'}`}>{d.day}</span>
                      </div>
                      <div className="flex-1 space-y-2 min-w-0">
                        {!working && <p className="text-xs text-slate-400 pt-1.5">Day off</p>}
                        {d.shifts.map((s, i) => (
                          <div key={i} className="flex flex-wrap items-center gap-2">
                            <TimeSelect label={`${d.day} shift ${i + 1} start`} value={s.start} onChange={(v) => updateShift(d.day, i, { start: v })} disabled={!canEdit} />
                            <span className="text-slate-400 text-xs">to</span>
                            <TimeSelect label={`${d.day} shift ${i + 1} end`} value={s.end} onChange={(v) => updateShift(d.day, i, { end: v })} disabled={!canEdit} />
                            <input type="text" aria-label={`${d.day} shift ${i + 1} name`} placeholder="Name (optional)" className={`${field} flex-1 min-w-[8rem]`} value={s.label || ''} onChange={(e) => updateShift(d.day, i, { label: e.target.value })} disabled={!canEdit} />
                            {canEdit && (
                              <button type="button" onClick={() => setDay(d.day, d.shifts.filter((_, j) => j !== i))} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer" aria-label={`Remove ${d.day} shift ${i + 1}`}>
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                        {canEdit && working && d.shifts.length < 4 && (
                          <button
                            type="button"
                            onClick={() => {
                              const last = d.shifts[d.shifts.length - 1];
                              setDay(d.day, [...d.shifts, { start: last && last.end < '17:00' ? '17:00' : '18:00', end: last && last.end < '17:00' ? '20:00' : '21:00', label: '' }]);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 dark:text-primary-300 hover:underline cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add shift
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </form>
          )}

          {tab === 'leave' && (
            <div className="space-y-4">
              {canLeave ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                  <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100">Mark unavailable</p>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <label className="text-xs">
                      <span className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">From</span>
                      <input type="date" className={`${field} w-full`} min={today} value={leaveForm.startDate} onChange={(e) => setLeaveForm((f) => ({ ...f, startDate: e.target.value, endDate: f.endDate < e.target.value ? e.target.value : f.endDate }))} />
                    </label>
                    <label className="text-xs">
                      <span className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">To</span>
                      <input type="date" className={`${field} w-full`} min={leaveForm.startDate || today} value={leaveForm.endDate} onChange={(e) => setLeaveForm((f) => ({ ...f, endDate: e.target.value }))} />
                    </label>
                    <label className="text-xs">
                      <span className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">Type</span>
                      <select className={`${field} w-full`} value={leaveForm.type} onChange={(e) => setLeaveForm((f) => ({ ...f, type: e.target.value }))}>
                        {(data.leaveTypes || ['Leave']).map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs">
                      <span className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">Reason (optional)</span>
                      <input type="text" maxLength={300} className={`${field} w-full`} value={leaveForm.reason} onChange={(e) => setLeaveForm((f) => ({ ...f, reason: e.target.value }))} placeholder="e.g. Medical conference" />
                    </label>
                  </div>
                  <div className="flex justify-end">
                    <Button size="sm" onClick={addLeave} isLoading={saving} leftIcon={CalendarOff}>
                      Save leave
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">View only. Ask the front desk or an administrator to record leave.</p>
              )}

              {affected && affected.length > 0 && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200" role="alert">
                  <p className="flex items-center gap-2 font-bold">
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    {affected.length} booked appointment{affected.length === 1 ? '' : 's'} fall in this leave — reschedule or move to another doctor
                  </p>
                  <ul className="mt-2 space-y-1">
                    {affected.map((a) => (
                      <li key={a._id} className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          <b>{a.patient?.name || 'Patient'}</b> <span className="font-mono">{a.patient?.patientId}</span> · {a.patient?.phone}
                        </span>
                        <span className="tabular-nums">
                          {fmtDate(a.date)} · {a.time} · token #{a.tokenNumber}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <Link to="/appointments" onClick={onClose} className="mt-2 inline-block font-semibold underline">
                    Open Appointments to reschedule
                  </Link>
                </div>
              )}

              <div>
                <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100 mb-2">Upcoming leave</p>
                {upcoming.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">No leave planned.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                    {upcoming.map((l) => (
                      <li key={l._id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs">
                        <span className="min-w-0">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {fmtDate(l.startDate)}
                            {fmtDate(l.startDate) !== fmtDate(l.endDate) ? ` – ${fmtDate(l.endDate)}` : ''}
                          </span>
                          <span className="ml-2 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 px-1.5 py-0.5 text-[10.5px] font-bold">{l.type}</span>
                          {l.reason && <span className="block text-slate-500 dark:text-slate-400 truncate">{l.reason}</span>}
                          {l.createdBy && <span className="block text-[10.5px] text-slate-400">Added by {l.createdBy}</span>}
                        </span>
                        {canLeave && (
                          <Button size="sm" variant="ghost" onClick={() => removeLeave(l._id)} className="text-rose-600" aria-label="Remove leave">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {past.length > 0 && (
                <details className="text-xs">
                  <summary className="cursor-pointer text-slate-500 dark:text-slate-400">Recent past leave ({past.length})</summary>
                  <ul className="mt-2 space-y-1 text-slate-600 dark:text-slate-300">
                    {past.map((l) => (
                      <li key={l._id}>
                        {fmtDate(l.startDate)} – {fmtDate(l.endDate)} · {l.type}
                        {l.reason ? ` · ${l.reason}` : ''}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

export default DoctorScheduleModal;
