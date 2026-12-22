import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarOff, ChevronLeft, ChevronRight, RefreshCw, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import useAuth from '@/hooks/useAuth';
import { getErrorMessage } from '@/utils/apiHelper';
import { todayIso, toLocalIsoDate } from '@/utils/localDate';
import { shiftsText, shiftRange } from '@/utils/timeFormat';
import scheduleService from '@/features/schedules/services/scheduleService';
import DoctorScheduleModal from '@/features/schedules/components/DoctorScheduleModal';

/* Status → colour + short explanation (status is always shown as text, never colour alone). */
const STATUS = {
  'On duty': { dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:ring-emerald-900', cell: 'bg-emerald-50/70 dark:bg-emerald-950/30' },
  'Later today': { dot: 'bg-sky-500', pill: 'bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950/50 dark:text-sky-200 dark:ring-sky-900', cell: 'bg-sky-50/60 dark:bg-sky-950/20' },
  'On break': { dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-900', cell: 'bg-amber-50/60 dark:bg-amber-950/20' },
  Working: { dot: 'bg-primary-500', pill: 'bg-primary-50 text-primary-800 ring-primary-200 dark:bg-primary-950/50 dark:text-primary-200 dark:ring-primary-900', cell: 'bg-primary-50/50 dark:bg-primary-950/20' },
  Finished: { dot: 'bg-slate-400', pill: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700', cell: 'bg-slate-50 dark:bg-slate-800/40' },
  Full: { dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-900', cell: 'bg-amber-50/70 dark:bg-amber-950/30' },
  Off: { dot: 'bg-slate-300 dark:bg-slate-600', pill: 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700', cell: '' },
  'On leave': { dot: 'bg-rose-500', pill: 'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:ring-rose-900', cell: 'bg-rose-50 dark:bg-rose-950/30' },
  'Not set': { dot: 'bg-slate-300 dark:bg-slate-600', pill: 'bg-white text-slate-500 ring-slate-300 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-600', cell: '' },
};
const styleOf = (s) => STATUS[s] || STATUS.Off;

const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  return toLocalIsoDate(new Date(y, m - 1, d + n));
};
const mondayOf = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const diff = (dt.getDay() + 6) % 7; // Monday = 0
  return toLocalIsoDate(new Date(y, m - 1, d - diff));
};
const dayLabel = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
};
const initials = (name) =>
  String(name || '?')
    .replace(/^dr\.?\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
const shiftText = (shifts) => shiftsText(shifts);

const StatusPill = ({ status }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${styleOf(status).pill}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${styleOf(status).dot}`} aria-hidden="true" />
    {status}
  </span>
);

export const SchedulesPage = () => {
  const { user, role } = useAuth();
  const today = todayIso();
  const [weekStart, setWeekStart] = useState(mondayOf(today));
  const [focusDay, setFocusDay] = useState(today);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState(null); // { doctorId, tab }
  const reqRef = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqRef.current;
    setLoading(true);
    setError('');
    try {
      const res = await scheduleService.getOverview(weekStart, 7);
      if (id !== reqRef.current) return;
      setData(res?.data || null);
    } catch (err) {
      if (id !== reqRef.current) return;
      setError(getErrorMessage(err, 'Could not load doctor schedules'));
    } finally {
      if (id === reqRef.current) setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    load();
  }, [load]);

  // Keep the "status now" fresh while the page stays open.
  useEffect(() => {
    const t = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, [load]);

  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const focus = dates.includes(focusDay) ? focusDay : dates[0];
  const focusIdx = dates.indexOf(focus);
  const doctors = data?.doctors || [];
  const isDoctor = role === 'Doctor';
  const myId = String(user?.id || user?._id || '');
  const canOpen = (docId) => data?.canManageShifts || data?.canManageLeave || (isDoctor && docId === myId);

  const counts = doctors.reduce((acc, d) => {
    const s = d.days[focusIdx]?.status;
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});
  const available = (counts['On duty'] || 0) + (counts['Later today'] || 0) + (counts['On break'] || 0) + (counts.Working || 0);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">Doctor schedules</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Working hours and leave. Appointments can only be booked inside a doctor&apos;s shifts, and never on leave days.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1">
            <Button variant="ghost" size="sm" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label="Previous week">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <button
              type="button"
              onClick={() => {
                setWeekStart(mondayOf(today));
                setFocusDay(today);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-900 cursor-pointer"
            >
              This week
            </button>
            <Button variant="ghost" size="sm" onClick={() => setWeekStart(addDays(weekStart, 7))} aria-label="Next week">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
            {dayLabel(dates[0])} – {dayLabel(dates[6])}
          </span>
          <Button variant="outline" size="sm" onClick={load} isLoading={loading} leftIcon={RefreshCw}>
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={load}>
            Retry
          </Button>
        </div>
      )}

      {/* Duty board for the focused day */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
        <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {focus === today ? 'On duty today' : `Availability on ${dayLabel(focus)}`}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {loading && !data ? 'Loading…' : `${available} of ${doctors.length} doctors available${counts['On leave'] ? ` · ${counts['On leave']} on leave` : ''}${counts['Not set'] ? ` · ${counts['Not set']} without set hours` : ''}`}
            </p>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="Choose day">
            {dates.map((d) => (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={d === focus}
                onClick={() => setFocusDay(d)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                  d === focus ? 'bg-primary-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {d === today ? 'Today' : dayLabel(d).split(',')[0]}
              </button>
            ))}
          </div>
        </header>
        <div className="px-5 pb-5">
          {loading && !data ? (
            <div className="h-32 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
          ) : doctors.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">No active doctors found. Add users with the Doctor role first.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {doctors.map((d) => {
                const day = d.days[focusIdx];
                const mine = isDoctor && d.doctor._id === myId;
                return (
                  <div key={d.doctor._id} className={`rounded-xl border p-3.5 flex flex-col gap-2 ${mine ? 'border-primary-300 dark:border-primary-800' : 'border-slate-200 dark:border-slate-800'}`}>
                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 shrink-0 rounded-full bg-primary-100 dark:bg-primary-950 text-primary-800 dark:text-primary-200 text-xs font-bold flex items-center justify-center">{initials(d.doctor.name)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate">
                          {d.doctor.name}
                          {mine && <span className="ml-1.5 text-[10px] font-semibold text-primary-700 dark:text-primary-300">(you)</span>}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{d.doctor.specialization || d.doctor.department || 'Doctor'}</p>
                      </div>
                      <StatusPill status={day.status} />
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-200 min-h-[2.25rem]">
                      {day.leave ? (
                        <span className="text-rose-700 dark:text-rose-300">
                          {day.leave.type}
                          {day.leave.reason ? ` — ${day.leave.reason}` : ''}
                        </span>
                      ) : day.shifts.length ? (
                        <>
                          <span className="font-semibold tabular-nums">{shiftText(day.shifts)}</span>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                            {day.booked} booked{d.cap ? ` of ${d.cap}` : ''} · {d.slotMinutes}-min slots
                          </span>
                        </>
                      ) : d.configured ? (
                        <span className="text-slate-500 dark:text-slate-400">Day off</span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">No working hours set — bookable any time ({day.booked} booked)</span>
                      )}
                    </div>
                    {canOpen(d.doctor._id) && (
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" variant="outline" leftIcon={Settings2} onClick={() => setEditor({ doctorId: d.doctor._id, tab: 'weekly' })}>
                          {data?.canManageShifts ? 'Edit hours' : 'View hours'}
                        </Button>
                        {(data?.canManageLeave || mine) && (
                          <Button size="sm" variant="ghost" leftIcon={CalendarOff} className="text-rose-700 dark:text-rose-300" onClick={() => setEditor({ doctorId: d.doctor._id, tab: 'leave' })}>
                            Mark leave
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Week grid */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
        <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Week at a glance</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Shift times and appointments booked per day. Select a doctor to see or change their hours and leave.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300" aria-label="Legend">
            {['Working', 'On leave', 'Full', 'Off', 'Not set'].map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${styleOf(s).dot}`} aria-hidden="true" />
                {s}
              </span>
            ))}
          </div>
        </header>
        <div className="overflow-x-auto pb-2">
          <table className="w-full min-w-[860px] text-xs">
            <thead>
              <tr className="text-left text-[11px] text-slate-500 dark:text-slate-400 border-y border-slate-100 dark:border-slate-800">
                <th className="px-5 py-2 font-semibold w-52">Doctor</th>
                {dates.map((d) => (
                  <th key={d} className={`px-2 py-2 font-semibold text-center ${d === today ? 'text-primary-700 dark:text-primary-300' : ''}`}>
                    {d === today ? 'Today' : dayLabel(d).split(',')[0]}
                    <span className="block font-normal">{dayLabel(d).split(', ')[1] || ''}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d.doctor._id} className="border-b last:border-0 border-slate-100 dark:border-slate-800 align-top">
                  <td className="px-5 py-2.5">
                    {canOpen(d.doctor._id) ? (
                      <button type="button" onClick={() => setEditor({ doctorId: d.doctor._id, tab: 'weekly' })} className="text-left font-semibold text-slate-900 dark:text-slate-100 hover:text-primary-700 dark:hover:text-primary-300 hover:underline cursor-pointer">
                        {d.doctor.name}
                      </button>
                    ) : (
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{d.doctor.name}</span>
                    )}
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">{d.summary || 'No working hours set'}</span>
                  </td>
                  {d.days.map((day) => (
                    <td key={day.date} className="px-1.5 py-1.5">
                      <div className={`h-full min-h-[3.25rem] rounded-lg px-2 py-1.5 text-center ${styleOf(day.status).cell} ${day.date === today ? 'ring-1 ring-primary-300 dark:ring-primary-800' : ''}`} title={`${d.doctor.name}, ${dayLabel(day.date)}: ${day.status}`}>
                        {day.leave ? (
                          <span className="font-semibold text-rose-700 dark:text-rose-300">{day.leave.type}</span>
                        ) : day.shifts.length ? (
                          <>
                            {day.shifts.map((s, i) => (
                              <span key={i} className="block tabular-nums text-slate-800 dark:text-slate-100 font-medium leading-tight">
                                {shiftRange(s)}
                              </span>
                            ))}
                          </>
                        ) : (
                          <span className="text-slate-400">{d.configured ? 'Off' : '—'}</span>
                        )}
                        {day.booked > 0 && (
                          <span className={`mt-1 inline-block rounded px-1 text-[10px] font-bold tabular-nums ${day.status === 'Full' ? 'bg-amber-200/70 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100' : 'bg-white/70 dark:bg-slate-900/60 text-slate-700 dark:text-slate-200'}`}>
                            {day.booked}
                            {d.cap ? `/${d.cap}` : ''} booked
                          </span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <DoctorScheduleModal
        isOpen={!!editor}
        onClose={() => setEditor(null)}
        doctorId={editor?.doctorId}
        initialTab={editor?.tab || 'weekly'}
        onChanged={load}
      />
    </div>
  );
};

export default SchedulesPage;
