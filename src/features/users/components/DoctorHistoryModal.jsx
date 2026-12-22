import React, { useEffect, useState } from 'react';
import { Stethoscope, RefreshCw } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import userService from '../services/userService';
import { errorText } from '@/features/patients/utils/listHelpers';
import { MeterList } from '@/features/reports/components/AdminAnalytics';
import { StatusChip, histDate, relativeDay } from '@/features/patients/components/PatientHistoryTimeline';

const PERIODS = [
  { id: 'last30', label: '30 days' },
  { id: 'last90', label: '90 days' },
  { id: 'thisYear', label: 'This year' },
  { id: 'all', label: 'All time' },
];

const pct = (v) => (v === null || v === undefined ? '—' : `${Math.round(v)}%`);
const inr = (v) => `₹${Math.round(Number(v) || 0).toLocaleString('en-IN')}`;

const Tile = ({ label, value, sub }) => (
  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 min-w-0">
    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{label}</p>
    <p className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-100 truncate">{value}</p>
    {sub && <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">{sub}</p>}
  </div>
);

const Section = ({ title, children, right }) => (
  <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
    <div className="flex items-center justify-between gap-2 mb-3">
      <h4 className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">{title}</h4>
      {right}
    </div>
    {children}
  </section>
);

/** Last 6 months: completed (brand) stacked under other booked appointments (grey). */
const MonthlyBars = ({ monthly }) => {
  const max = Math.max(1, ...monthly.map((m) => m.appointments));
  return (
    <div>
      <div className="flex items-end gap-2 h-32">
        {monthly.map((m) => {
          const other = Math.max(0, m.appointments - m.completed);
          return (
            <div key={m.month} className="flex-1 h-full flex flex-col items-center justify-end gap-1" title={`${m.month}: ${m.appointments} booked, ${m.completed} completed`}>
              <span className="text-[10px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">{m.appointments || ''}</span>
              <div className="w-full max-w-[30px] flex flex-col justify-end gap-[2px]" style={{ height: `${(m.appointments / max) * 80}%` }}>
                {other > 0 && <div className="rounded-t-[4px] bg-slate-300 dark:bg-slate-600" style={{ flexGrow: other }} />}
                {m.completed > 0 && (
                  <div className={`${other > 0 ? '' : 'rounded-t-[4px]'} bg-[var(--chart-1)]`} style={{ flexGrow: m.completed }} />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex gap-2 border-t border-slate-200 dark:border-slate-700 pt-1">
        {monthly.map((m) => (
          <span key={m.month} className="flex-1 text-center text-[10px] text-slate-500 dark:text-slate-400">{m.month}</span>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-4 text-[11px] text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--chart-1)]" aria-hidden="true" />Completed</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-[3px] bg-slate-300 dark:bg-slate-600" aria-hidden="true" />Other booked</span>
      </div>
    </div>
  );
};

export const DoctorHistoryModal = ({ isOpen, onClose, doctor }) => {
  const doctorId = doctor?._id || doctor?.doctorId;
  const [period, setPeriod] = useState('last90');
  const [state, setState] = useState({ status: 'idle', data: null, error: '' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (isOpen) setPeriod('last90');
  }, [isOpen, doctorId]);

  useEffect(() => {
    if (!isOpen || !doctorId) return undefined;
    let active = true;
    setState((s) => ({ status: 'loading', data: s.data?.doctor?._id === doctorId ? s.data : null, error: '' }));
    userService
      .getDoctorHistory(doctorId, period)
      .then((res) => active && setState({ status: 'done', data: res?.data || null, error: '' }))
      .catch((err) => active && setState({ status: 'error', data: null, error: errorText(err, 'Could not load doctor history') }));
    return () => {
      active = false;
    };
  }, [isOpen, doctorId, period, reloadKey]);

  if (!doctor) return null;
  const d = state.data;
  const s = d?.stats || {};
  const info = d?.doctor || doctor;
  const loading = state.status === 'loading' && !d;

  return (
    <Modal
      icon={Stethoscope}
      isOpen={isOpen}
      onClose={onClose}
      title={info.name || 'Doctor history'}
      subtitle={[...new Set([info.specialization || info.specialty, info.department].filter(Boolean)), info.employeeId].filter(Boolean).join(' · ') || 'Doctor history'}
      maxWidth="max-w-4xl"
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className={`space-y-4 transition-opacity ${state.status === 'loading' && d ? 'opacity-60' : ''}`} aria-busy={state.status === 'loading'}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-0.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80" role="tablist" aria-label="History period">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={period === p.id}
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  period === p.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs ring-1 ring-slate-200 dark:ring-slate-700'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {d?.doctor?.joinedAt && <span className="text-[11px] text-slate-500 dark:text-slate-400">With the hospital since {histDate(d.doctor.joinedAt)}</span>}
        </div>

        {state.status === 'error' && (
          <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
            <span>{state.error}</span>
            <Button size="sm" variant="outline" onClick={() => setReloadKey((k) => k + 1)} leftIcon={RefreshCw}>
              Retry
            </Button>
          </div>
        )}

        {loading && <div className="h-64 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />}

        {d && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <Tile label="Appointments" value={s.booked ?? 0} sub={`${s.waiting || 0} still in queue`} />
              <Tile label="Completed" value={s.completed ?? 0} sub={`${pct(s.completionRate)} completion`} />
              <Tile label="Patients seen" value={s.uniquePatients ?? 0} sub={`${s.newVisits || 0} new · ${s.followUps || 0} follow-up`} />
              <Tile label="Consultations" value={s.consultations ?? 0} sub="recorded" />
              <Tile label="No-shows" value={s.noShows ?? 0} sub={`${pct(s.noShowRate)} · ${s.cancelled || 0} cancelled`} />
              {d.access?.billing ? <Tile label="Revenue" value={inr(s.revenue)} sub="net of returns" /> : <Tile label="Cancelled" value={s.cancelled ?? 0} sub="appointments" />}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Section title="Last 6 months">
                <MonthlyBars monthly={d.monthly || []} />
              </Section>
              <Section title={d.access?.clinical ? 'Most common diagnoses' : 'New vs follow-up'}>
                {d.access?.clinical ? (
                  d.topDiagnoses?.length ? (
                    <MeterList rows={d.topDiagnoses.map((x) => ({ key: x.diagnosis, label: x.diagnosis, value: x.count }))} />
                  ) : (
                    <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">No diagnoses recorded in this period.</p>
                  )
                ) : (
                  <MeterList
                    rows={[
                      { key: 'new', label: 'New visits', value: s.newVisits || 0 },
                      { key: 'fu', label: 'Follow-ups', value: s.followUps || 0 },
                    ]}
                  />
                )}
              </Section>
              <Section title="Regular patients">
                {d.regularPatients?.length ? (
                  <ul className="space-y-2">
                    {d.regularPatients.map((p) => (
                      <li key={p._id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="min-w-0">
                          <span className="block font-semibold text-slate-800 dark:text-slate-100 truncate">{p.name}</span>
                          <span className="block text-[10.5px] text-slate-500 dark:text-slate-400 font-mono">{p.patientId} · last {histDate(p.lastVisit)}</span>
                        </span>
                        <span className="shrink-0 rounded-md bg-primary-50 dark:bg-primary-950/60 text-primary-800 dark:text-primary-200 px-1.5 py-0.5 text-[11px] font-bold tabular-nums">
                          {p.visits} visit{p.visits === 1 ? '' : 's'}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">No patients seen in this period.</p>
                )}
              </Section>
            </div>

            <Section title="Recent appointments" right={<span className="text-[11px] text-slate-500 dark:text-slate-400">latest {d.recent?.length || 0}</span>}>
              {d.recent?.length ? (
                <div className="overflow-x-auto -mx-3.5">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                        <th className="px-3.5 py-2 font-semibold">Date</th>
                        <th className="px-3 py-2 font-semibold">Patient</th>
                        <th className="px-3 py-2 font-semibold">Visit</th>
                        <th className="px-3 py-2 font-semibold">{d.access?.clinical ? 'Diagnosis / reason' : 'Reason'}</th>
                        <th className="px-3.5 py-2 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.recent.map((a) => (
                        <tr key={a._id} className="border-b last:border-0 border-slate-100 dark:border-slate-800 align-top">
                          <td className="px-3.5 py-2 whitespace-nowrap">
                            <span className="font-semibold text-slate-800 dark:text-slate-100">{histDate(a.date)}</span>
                            <span className="block text-[10.5px] text-slate-500 dark:text-slate-400">{a.time} · {relativeDay(a.date)}</span>
                          </td>
                          <td className="px-3 py-2">
                            <span className="font-semibold text-slate-800 dark:text-slate-100">{a.patient?.name || '—'}</span>
                            <span className="block text-[10.5px] text-slate-500 dark:text-slate-400 font-mono">
                              {[a.patient?.patientId, a.patient?.gender, a.patient?.age ? `${a.patient.age} yrs` : null].filter(Boolean).join(' · ')}
                            </span>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-700 dark:text-slate-200">{a.visitType === 'Follow-up' ? 'Follow-up' : 'New'}</td>
                          <td className="px-3 py-2 text-slate-700 dark:text-slate-200">
                            {a.diagnosis ? <span className="font-semibold">{a.diagnosis}</span> : null}
                            {a.reasonForVisit && <span className={`block ${a.diagnosis ? 'text-[10.5px] text-slate-500 dark:text-slate-400' : ''}`}>{a.reasonForVisit}</span>}
                            {!a.diagnosis && !a.reasonForVisit && <span className="text-slate-400">—</span>}
                          </td>
                          <td className="px-3.5 py-2 text-right"><StatusChip status={a.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">No appointments in this period.</p>
              )}
            </Section>
          </>
        )}
      </div>
    </Modal>
  );
};

export default DoctorHistoryModal;
