import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  Stethoscope,
  Pill,
  Receipt,
  CalendarClock,
  ChevronDown,
  FlaskConical,
  HeartPulse,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import patientService from '../services/patientService';
import { errorText } from '../utils/listHelpers';

/* ------------------------------------------------------------------ *
 * Data hook
 * ------------------------------------------------------------------ */

/** Loads GET /patients/:id/history. Ignores stale responses when the id changes. */
export const usePatientHistory = (patientId, { enabled = true, summary = false } = {}) => {
  const [state, setState] = useState({ status: 'idle', data: null, error: '' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!enabled || !patientId) {
      setState({ status: 'idle', data: null, error: '' });
      return undefined;
    }
    let active = true;
    setState((s) => ({ status: 'loading', data: s.data && s.data.patient?._id === patientId ? s.data : null, error: '' }));
    patientService
      .getPatientHistory(patientId, { summary })
      .then((res) => active && setState({ status: 'done', data: res?.data || null, error: '' }))
      .catch((err) => active && setState({ status: 'error', data: null, error: errorText(err, 'Could not load patient history') }));
    return () => {
      active = false;
    };
  }, [patientId, enabled, summary, reloadKey]);

  return { ...state, reload: () => setReloadKey((k) => k + 1) };
};

/* ------------------------------------------------------------------ *
 * Formatting
 * ------------------------------------------------------------------ */

export const histDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

/** "Today", "Yesterday", "3 days ago", "2 months ago" */
export const relativeDay = (d) => {
  if (!d) return '';
  const day = (x) => {
    const t = new Date(x);
    t.setHours(0, 0, 0, 0);
    return t.getTime();
  };
  const diff = Math.round((day(new Date()) - day(d)) / 86400000);
  if (diff === 0) return 'today';
  if (diff === 1) return 'yesterday';
  if (diff === -1) return 'tomorrow';
  if (diff < 0) return `in ${-diff} days`;
  if (diff < 31) return `${diff} days ago`;
  const months = Math.round(diff / 30.4);
  if (months < 12) return `${months} month${months > 1 ? 's' : ''} ago`;
  const years = Math.round(diff / 365);
  return `${years} year${years > 1 ? 's' : ''} ago`;
};

const inr = (v) => `₹${(Number(v) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const STATUS_TONE = {
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900',
  'In Consultation': 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-900',
  Waiting: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  'No Show': 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900',
  Cancelled: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-900',
};

export const StatusChip = ({ status }) =>
  status ? (
    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold ring-1 ${STATUS_TONE[status] || STATUS_TONE.Waiting}`}>
      {status}
    </span>
  ) : null;

const VITAL_LABELS = [
  ['bp', 'BP'],
  ['pulse', 'Pulse'],
  ['temperature', 'Temp'],
  ['spo2', 'SpO₂'],
  ['weight', 'Wt'],
  ['height', 'Ht'],
  ['respRate', 'RR'],
];

/* ------------------------------------------------------------------ *
 * Pieces
 * ------------------------------------------------------------------ */

export const DoctorChip = ({ doctor, onClick, meta }) => {
  if (!doctor) return <span className="text-slate-400">—</span>;
  const inner = (
    <>
      <span className="w-5 h-5 shrink-0 rounded-full bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 text-[9px] font-bold flex items-center justify-center">
        {doctor.name.replace(/^dr\.?\s*/i, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
      </span>
      <span className="truncate">{doctor.name}</span>
      {meta && <span className="text-slate-500 dark:text-slate-400 font-normal shrink-0">{meta}</span>}
    </>
  );
  return onClick ? (
    <button
      type="button"
      onClick={() => onClick(doctor)}
      title={`Open ${doctor.name}'s history`}
      className="inline-flex items-center gap-1.5 max-w-full rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-0.5 pr-2.5 py-0.5 text-[11.5px] font-semibold text-slate-800 dark:text-slate-100 hover:border-primary-300 hover:bg-primary-50/60 dark:hover:bg-primary-950/40 cursor-pointer"
    >
      {inner}
    </button>
  ) : (
    <span className="inline-flex items-center gap-1.5 max-w-full text-[11.5px] font-semibold text-slate-800 dark:text-slate-100">{inner}</span>
  );
};

const Stat = ({ label, value, sub, tone }) => (
  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 min-w-0">
    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{label}</p>
    <p className={`text-base font-extrabold tabular-nums truncate ${tone || 'text-slate-900 dark:text-slate-100'}`}>{value}</p>
    {sub && <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">{sub}</p>}
  </div>
);

const ConsultationBlock = ({ c }) => {
  const vitals = VITAL_LABELS.filter(([k]) => c.vitals && String(c.vitals[k] || '').trim());
  const meds = c.prescription?.medicines || [];
  return (
    <div className="mt-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 space-y-2.5">
      <div className="flex items-start gap-2">
        <Stethoscope className="w-4 h-4 mt-0.5 shrink-0 text-primary-600 dark:text-primary-400" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">{c.diagnosis || 'Consultation'}</p>
          {(c.chiefComplaint || c.symptoms) && (
            <p className="text-[11.5px] text-slate-600 dark:text-slate-300">
              {[c.chiefComplaint, c.symptoms].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      </div>

      {vitals.length > 0 && (
        <div className="flex items-start gap-2">
          <HeartPulse className="w-4 h-4 mt-0.5 shrink-0 text-rose-500" aria-hidden="true" />
          <div className="flex flex-wrap gap-1.5">
            {vitals.map(([k, label]) => (
              <span key={k} className="rounded-md bg-white dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-700 px-1.5 py-0.5 text-[10.5px] text-slate-700 dark:text-slate-200">
                <span className="text-slate-500 dark:text-slate-400">{label}</span> <b className="font-semibold">{c.vitals[k]}</b>
              </span>
            ))}
          </div>
        </div>
      )}

      {meds.length > 0 && (
        <div className="flex items-start gap-2">
          <Pill className="w-4 h-4 mt-0.5 shrink-0 text-violet-500" aria-hidden="true" />
          <ul className="space-y-0.5 text-[11.5px] text-slate-700 dark:text-slate-200 min-w-0">
            {meds.map((m, i) => (
              <li key={i}>
                <span className="font-semibold">{[m.medicineName, m.strength].filter(Boolean).join(' ')}</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {[m.dosage, m.frequency, m.duration, m.timing].filter(Boolean).length
                    ? ` — ${[m.dosage, m.frequency, m.duration, m.timing].filter(Boolean).join(', ')}`
                    : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {c.procedures?.length > 0 && (
        <div className="flex items-start gap-2 text-[11.5px] text-slate-700 dark:text-slate-200">
          <Sparkles className="w-4 h-4 mt-0.5 shrink-0 text-primary-500" aria-hidden="true" />
          <span>
            {c.procedures
              .map((p) => (p.notes ? `${p.procedureName} (${p.notes})` : p.procedureName))
              .join(', ')}
          </span>
        </div>
      )}

      {c.labRecommendations?.length > 0 && (
        <div className="flex items-start gap-2 text-[11.5px] text-slate-700 dark:text-slate-200">
          <FlaskConical className="w-4 h-4 mt-0.5 shrink-0 text-sky-500" aria-hidden="true" />
          <span>{c.labRecommendations.join(', ')}</span>
        </div>
      )}

      {(c.advice || c.followUp) && (
        <div className="text-[11.5px] text-slate-600 dark:text-slate-300 space-y-0.5 pl-6">
          {c.advice && <p><span className="font-semibold">Advice:</span> {c.advice}</p>}
          {c.followUp && (
            <p className="text-amber-800 dark:text-amber-300">
              <span className="font-semibold">Follow-up:</span> {histDate(c.followUp.date)}
              {c.followUp.remarks ? ` — ${c.followUp.remarks}` : ''}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

const BillLine = ({ bill }) => (
  <div className="mt-2 flex items-center gap-2 text-[11.5px] text-slate-600 dark:text-slate-300">
    <Receipt className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
    <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">{bill.billNumber}</span>
    <span className="tabular-nums">{inr(bill.grandTotal)}</span>
    <span className={bill.paymentStatus === 'Paid' ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300 font-semibold'}>
      {bill.paymentStatus}
      {Number(bill.balanceAmount) > 0 ? ` · due ${inr(bill.balanceAmount)}` : ''}
    </span>
  </div>
);

const TimelineEntry = ({ entry, onDoctorClick, defaultOpen }) => {
  const [open, setOpen] = useState(defaultOpen);
  const c = entry.consultation;
  const expandable = Boolean(c);
  const muted = entry.status === 'Cancelled' || entry.status === 'No Show';

  return (
    <li className="relative pl-8">
      <span
        className={`absolute left-0 top-1 w-[22px] h-[22px] rounded-full ring-4 ring-white dark:ring-slate-900 flex items-center justify-center ${
          c ? 'bg-primary-600 text-white' : muted ? 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-300' : 'bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300'
        }`}
        aria-hidden="true"
      >
        {c ? <Stethoscope className="w-3 h-3" /> : <CalendarDays className="w-3 h-3" />}
      </span>

      <div className={`rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 ${muted ? 'opacity-75' : ''}`}>
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          <div className="min-w-0">
            <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
              {histDate(entry.date)}
              {entry.time && <span className="font-medium text-slate-500 dark:text-slate-400"> · {entry.time}</span>}
              <span className="font-normal text-slate-400 dark:text-slate-500"> · {relativeDay(entry.date)}</span>
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <DoctorChip doctor={entry.doctor} onClick={onDoctorClick} />
              {entry.department && <span className="text-[11px] text-slate-500 dark:text-slate-400">{entry.department}</span>}
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {entry.visitType && (
              <span className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">{entry.visitType === 'Follow-up' ? 'Follow-up' : 'New visit'}</span>
            )}
            {entry.priority && entry.priority !== 'Normal' && (
              <span className="text-[10.5px] font-bold text-rose-700 dark:text-rose-300">{entry.priority}</span>
            )}
            <StatusChip status={entry.kind === 'consultation' ? 'Completed' : entry.status} />
          </div>
        </div>

        {(entry.reasonForVisit || entry.appointmentId) && (
          <p className="mt-1.5 text-[11.5px] text-slate-600 dark:text-slate-300">
            {entry.reasonForVisit && <span>Reason: {entry.reasonForVisit}</span>}
            {entry.appointmentId && (
              <span className="text-slate-400 dark:text-slate-500 font-mono">
                {entry.reasonForVisit ? ' · ' : ''}
                {entry.appointmentId}
                {entry.tokenNumber ? ` · Token #${entry.tokenNumber}` : ''}
              </span>
            )}
          </p>
        )}

        {expandable && open && <ConsultationBlock c={c} />}
        {expandable && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-primary-700 dark:text-primary-300 hover:underline cursor-pointer"
          >
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
            {open ? 'Hide consultation' : `Consultation: ${c.diagnosis || 'details'}`}
          </button>
        )}
        {entry.bill && <BillLine bill={entry.bill} />}
      </div>
    </li>
  );
};

/* ------------------------------------------------------------------ *
 * Main view
 * ------------------------------------------------------------------ */

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'visited', label: 'Visits' },
  { id: 'missed', label: 'Cancelled / no-show' },
];

export const PatientHistoryTimeline = ({ history, onDoctorClick }) => {
  const [filter, setFilter] = useState('all');
  if (!history) return null;
  const { stats = {}, doctors = [], timeline = [], billing, upcoming, access = {}, unlinkedBills = [] } = history;

  const shown = timeline.filter((t) => {
    if (filter === 'visited') return t.kind === 'consultation' || ['Completed', 'In Consultation'].includes(t.status);
    if (filter === 'missed') return ['Cancelled', 'No Show'].includes(t.status);
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <Stat label="Completed visits" value={stats.completedVisits ?? 0} sub={`${stats.totalAppointments ?? 0} appointments booked`} />
        <Stat
          label="Last visit"
          value={stats.lastVisitDate ? histDate(stats.lastVisitDate) : 'No visits yet'}
          sub={stats.lastVisitDate ? relativeDay(stats.lastVisitDate) : undefined}
        />
        <Stat label="Patient since" value={stats.firstVisit ? histDate(stats.firstVisit) : histDate(history.patient?.createdAt)} sub={stats.firstVisit ? 'first visit' : 'registered'} />
        {billing ? (
          <Stat
            label="Outstanding dues"
            value={inr(billing.outstanding)}
            sub={`${billing.bills} bill${billing.bills === 1 ? '' : 's'} · ${inr(billing.billed)} billed`}
            tone={Number(billing.outstanding) > 0 ? 'text-amber-700 dark:text-amber-300' : undefined}
          />
        ) : (
          <Stat label="Missed" value={(stats.noShows || 0) + (stats.cancelled || 0)} sub="cancelled or no-show" />
        )}
      </div>

      {upcoming && (
        <div className="flex items-center gap-2.5 rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30 px-3 py-2 text-[12px] text-sky-900 dark:text-sky-200">
          <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Upcoming: <b>{histDate(upcoming.date)}</b> {upcoming.time ? `at ${upcoming.time}` : ''} with <b>{upcoming.doctor?.name || '—'}</b>
            {upcoming.tokenNumber ? ` · Token #${upcoming.tokenNumber}` : ''} ({upcoming.status})
          </span>
        </div>
      )}

      {/* Doctors consulted */}
      {doctors.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Doctors consulted</p>
          <div className="flex flex-wrap gap-1.5">
            {doctors.map((d) => (
              <DoctorChip key={d._id} doctor={d} onClick={onDoctorClick} meta={`${d.visits} visit${d.visits === 1 ? '' : 's'} · last ${histDate(d.lastVisit)}`} />
            ))}
          </div>
        </div>
      )}

      {!access.clinical && (
        <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          Diagnoses and prescriptions are visible to clinical staff only.
        </p>
      )}

      {/* Timeline */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">Visit timeline</p>
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800" role="tablist" aria-label="Filter visits">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  filter === f.id ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {timeline.length === 0 ? 'No appointments or consultations recorded for this patient yet.' : 'Nothing matches this filter.'}
          </p>
        ) : (
          <ol className="relative space-y-3 before:absolute before:left-[10px] before:top-3 before:bottom-3 before:w-px before:bg-slate-200 dark:before:bg-slate-700">
            {shown.map((t, i) => (
              <TimelineEntry key={`${t.kind}-${t._id}`} entry={t} onDoctorClick={onDoctorClick} defaultOpen={i === 0 && Boolean(t.consultation)} />
            ))}
          </ol>
        )}
      </div>

      {unlinkedBills.length > 0 && (
        <div>
          <p className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100 mb-1">Other bills</p>
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 pb-2">
            {unlinkedBills.map((b) => (
              <div key={b._id} className="flex items-center justify-between gap-2">
                <BillLine bill={b} />
                <span className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{histDate(b.date)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientHistoryTimeline;
