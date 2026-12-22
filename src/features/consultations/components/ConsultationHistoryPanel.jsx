import React from 'react';
import { History, AlertTriangle, Pill, CalendarClock, RefreshCw, Copy, FileText } from 'lucide-react';
import { usePatientHistory, histDate, relativeDay } from '@/features/patients/components/PatientHistoryTimeline';
import { hasRealAllergies } from '@/features/patients/utils/patientHelpers';

const VITAL_COLS = [
  ['bp', 'BP'],
  ['pulse', 'Pulse'],
  ['temperature', 'Temp'],
  ['spo2', 'SpO₂'],
  ['weight', 'Wt'],
];

const has = (v) => v !== undefined && v !== null && String(v).trim() !== '';

/**
 * Side panel shown while a doctor writes a consultation: allergies, earlier diagnoses and
 * prescriptions, vitals trend and follow-up advice — with one-click "repeat prescription".
 */
export const ConsultationHistoryPanel = ({ patient, currentAppointmentId, onRepeatPrescription, onOpenFull, enabled = true }) => {
  const history = usePatientHistory(patient?._id, { enabled: enabled && Boolean(patient?._id) });
  const d = history.data;
  const p = { ...(patient || {}), ...(d?.patient || {}) };

  // Earlier consultations only (not the appointment being written now).
  const past = (d?.timeline || []).filter((t) => t.consultation && t._id !== currentAppointmentId);
  const vitalsRows = past.filter((t) => VITAL_COLS.some(([k]) => has(t.consultation.vitals?.[k]))).slice(0, 5);
  const usedCols = VITAL_COLS.filter(([k]) => vitalsRows.some((t) => has(t.consultation.vitals?.[k])));
  const lastFollowUp = past.find((t) => t.consultation.followUp)?.consultation.followUp;
  const missed = (d?.stats?.noShows || 0) + (d?.stats?.cancelled || 0);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[13px] font-bold text-slate-900 dark:text-slate-100">
          <History className="w-4 h-4 text-primary-600 dark:text-primary-400" aria-hidden="true" />
          Patient history
        </p>
        {onOpenFull && d && (
          <button type="button" onClick={onOpenFull} className="text-[11.5px] font-semibold text-primary-700 dark:text-primary-300 hover:underline cursor-pointer">
            Full history
          </button>
        )}
      </div>

      {/* Always-visible safety information */}
      {hasRealAllergies(p.allergies) ? (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-2 text-rose-800 dark:text-rose-200" role="alert">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" />
          <span><b>Allergies:</b> {p.allergies}</span>
        </div>
      ) : (
        <p className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-2.5 py-2 text-slate-600 dark:text-slate-300">No known allergies recorded.</p>
      )}
      {p.medicalNotes && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 px-2.5 py-2 text-amber-900 dark:text-amber-200">
          <FileText className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" />
          <span><b>Medical notes:</b> {p.medicalNotes}</span>
        </div>
      )}

      {history.status === 'error' && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 px-2.5 py-2 text-rose-700 dark:text-rose-300">
          <span>{history.error}</span>
          <button type="button" onClick={history.reload} className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer">
            <RefreshCw className="w-3 h-3" aria-hidden="true" /> Retry
          </button>
        </div>
      )}

      {!d && history.status !== 'error' && <div className="h-40 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}

      {d && (
        <>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-1.5 py-2">
              <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-100">{d.stats.completedVisits}</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">visits</p>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-1.5 py-2">
              <p className="text-[12px] font-bold text-slate-900 dark:text-slate-100 leading-tight pt-0.5">{d.stats.lastVisitDate ? relativeDay(d.stats.lastVisitDate) : '—'}</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">last visit</p>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-1.5 py-2">
              <p className={`text-base font-extrabold tabular-nums ${missed ? 'text-amber-700 dark:text-amber-300' : 'text-slate-900 dark:text-slate-100'}`}>{missed}</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">missed</p>
            </div>
          </div>

          {lastFollowUp && (
            <div className="flex items-start gap-2 rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30 px-2.5 py-2 text-sky-900 dark:text-sky-200">
              <CalendarClock className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" />
              <span>
                Follow-up was advised for <b>{histDate(lastFollowUp.date)}</b>
                {lastFollowUp.remarks ? ` — ${lastFollowUp.remarks}` : ''}.
              </span>
            </div>
          )}

          {past.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 px-3 py-5 text-center text-slate-500 dark:text-slate-400">
              First consultation — no earlier visits on record.
            </p>
          ) : (
            <>
              {/* Vitals trend */}
              {vitalsRows.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Vitals trend</p>
                  <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-[11px]">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                          <th className="px-2 py-1 text-left font-semibold">Date</th>
                          {usedCols.map(([k, label]) => (
                            <th key={k} className="px-2 py-1 text-right font-semibold">{label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {vitalsRows.map((t) => (
                          <tr key={t._id} className="border-t border-slate-100 dark:border-slate-800">
                            <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-300">
                              {new Date(t.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                            </td>
                            {usedCols.map(([k]) => (
                              <td key={k} className="px-2 py-1 text-right tabular-nums font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                {has(t.consultation.vitals?.[k]) ? t.consultation.vitals[k] : '—'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Earlier consultations */}
              <div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Earlier consultations</p>
                <ol className="space-y-2">
                  {past.slice(0, 6).map((t) => {
                    const c = t.consultation;
                    const meds = c.prescription?.medicines || [];
                    return (
                      <li key={t._id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-bold text-slate-900 dark:text-slate-100">{c.diagnosis || 'Consultation'}</p>
                          <span className="shrink-0 text-[10.5px] text-slate-500 dark:text-slate-400" title={histDate(t.date)}>{relativeDay(t.date)}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {histDate(t.date)} · {t.doctor?.name || '—'}
                        </p>
                        {c.chiefComplaint && <p className="mt-1 text-slate-600 dark:text-slate-300">{c.chiefComplaint}</p>}
                        {meds.length > 0 && (
                          <div className="mt-1.5 flex items-start gap-1.5">
                            <Pill className="w-3.5 h-3.5 shrink-0 mt-px text-violet-500" aria-hidden="true" />
                            <p className="text-slate-700 dark:text-slate-200">
                              {meds.map((m) => [m.medicineName, m.strength].filter(Boolean).join(' ')).join(', ')}
                            </p>
                          </div>
                        )}
                        {c.advice && <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Advice: {c.advice}</p>}
                        {meds.length > 0 && onRepeatPrescription && (
                          <button
                            type="button"
                            onClick={() => onRepeatPrescription(meds, t)}
                            className="mt-2 inline-flex items-center gap-1 rounded-md border border-primary-200 dark:border-primary-900 bg-primary-50/70 dark:bg-primary-950/40 px-2 py-1 text-[11px] font-semibold text-primary-800 dark:text-primary-200 hover:bg-primary-100 dark:hover:bg-primary-950 cursor-pointer"
                            title="Copy these medicines into today's prescription"
                          >
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            Repeat prescription
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ol>
                {past.length > 6 && (
                  <button type="button" onClick={onOpenFull} className="mt-2 text-[11.5px] font-semibold text-primary-700 dark:text-primary-300 hover:underline cursor-pointer">
                    {past.length - 6} more earlier consultation{past.length - 6 === 1 ? '' : 's'} — open full history
                  </button>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default ConsultationHistoryPanel;
