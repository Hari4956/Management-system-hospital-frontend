import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, Printer, UserRound } from 'lucide-react';
import { formatDate } from '@/utils/dateFormatter';
import billingService from '@/features/billing/services/billingService';
import { getPatientName } from '../utils/patientHelpers';
import { errorText, money } from '../utils/listHelpers';
import { billStatusVariant, paymentStatusVariant } from '@/features/billing/utils/billStatus';
import { DoctorHistoryModal } from '@/features/users/components/DoctorHistoryModal';
import { PatientHistoryTimeline, usePatientHistory, histDate } from './PatientHistoryTimeline';

const useTabData = (enabled, loader, deps) => {
  const [state, setState] = useState({ status: 'idle', data: [], error: '' });
  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    setState({ status: 'loading', data: [], error: '' });
    loader()
      .then((data) => {
        if (active) setState({ status: 'done', data: data || [], error: '' });
      })
      .catch((err) => {
        if (active) setState({ status: 'error', data: [], error: errorText(err, 'Could not load records') });
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
  return state;
};

const TabStatus = ({ state, emptyText }) => {
  if (state.status === 'loading' || state.status === 'idle') {
    return <p className="p-3 text-center text-slate-400">Loading...</p>;
  }
  if (state.status === 'error') return <p className="p-3 text-center text-rose-600 font-semibold">{state.error}</p>;
  if (state.data.length === 0) return <p className="p-3 text-center text-slate-400">{emptyText}</p>;
  return null;
};

export const PatientDetailsModal = ({ isOpen, onClose, patientData, onPrintCard }) => {
  const [activeTab, setActiveTab] = useState('basic');
  const patientId = patientData?._id;

  useEffect(() => {
    setActiveTab('basic');
  }, [patientId]);

  // Appointments + consultations + prescriptions in one request (clinical parts only for clinical staff).
  const history = usePatientHistory(patientId, {
    enabled: !!patientId && isOpen && (activeTab === 'visits' || activeTab === 'prescriptions'),
  });
  const [historyDoctor, setHistoryDoctor] = useState(null);

  const billsState = useTabData(
    !!patientId && isOpen && activeTab === 'billing',
    async () => {
      const res = await billingService.getBills({ patientId, limit: 20, sortBy: 'createdAt', sortOrder: 'desc' });
      return res?.data || [];
    },
    [patientId]
  );

  const prescriptions = (history.data?.timeline || [])
    .filter((t) => t.consultation?.prescription?.medicines?.length)
    .map((t) => ({
      id: t.consultation.prescription._id,
      date: t.consultation.date || t.date,
      doctor: t.doctor?.name || '',
      diagnosis: t.consultation.diagnosis,
      medicines: t.consultation.prescription.medicines,
    }));

  if (!patientData) return null;

  const displayName = getPatientName(patientData, 'Patient');
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <Modal
      icon={UserRound}
      isOpen={isOpen}
      onClose={onClose}
      title={`Patient Record - ${displayName}`}
      subtitle={`Patient ID: ${patientData.patientId}`}
      maxWidth="max-w-3xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={() => onPrintCard(patientData)} leftIcon={Printer}>
            Print Patient Card
          </Button>
          <Button size="sm" onClick={onClose}>
            Close Record
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Header Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-primary-600 text-white font-extrabold text-lg flex items-center justify-center shrink-0 shadow-md">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {displayName}
                </h3>
                <Badge variant={patientData.status === 'Active' ? 'success' : 'danger'} dot>
                  {patientData.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {[
                  patientData.gender,
                  patientData.age !== undefined && patientData.age !== null ? `${patientData.age} Years` : null,
                  patientData.dateOfBirth ? `DOB: ${formatDate(patientData.dateOfBirth, 'short')}` : null,
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:text-right">
            <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 font-extrabold text-sm border border-rose-200 dark:border-rose-800">
              Blood: {patientData.bloodGroup || 'Unknown'}
            </div>
          </div>
        </div>

        {/* Section Tabs Bar */}
        <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto text-xs font-semibold pb-1">
          {[
            { id: 'basic', label: 'Basic Information' },
            { id: 'emergency', label: 'Emergency Contact' },
            { id: 'notes', label: 'Notes & Allergies' },
            { id: 'visits', label: 'Visit History' },
            { id: 'billing', label: 'Billing History' },
            { id: 'prescriptions', label: 'Prescriptions' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Basic Information */}
        {activeTab === 'basic' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs animate-fade-in pt-2">
            <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">Mobile Phone Number</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">{patientData.phone || 'N/A'}</p>
            </div>
            <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">Email Address</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">{patientData.email || 'None provided'}</p>
            </div>
            <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 sm:col-span-2">
              <span className="text-slate-400">Residential Address</span>
              <p className="font-medium text-slate-800 dark:text-slate-200">{patientData.address || 'No address registered'}</p>
            </div>
            <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">Registration Date</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">{formatDate(patientData.createdAt, 'medium')}</p>
            </div>
          </div>
        )}

        {/* Tab 2: Emergency Contact */}
        {activeTab === 'emergency' && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs animate-fade-in">
            <h4 className="font-bold text-slate-900 dark:text-slate-100">Emergency Contact Person</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-400">Contact Name</span>
                <p className="font-bold text-slate-800 dark:text-slate-200">{patientData.emergencyContactName || 'Not specified'}</p>
              </div>
              <div>
                <span className="text-slate-400">Emergency Phone</span>
                <p className="font-bold text-slate-800 dark:text-slate-200">{patientData.emergencyContactPhone || 'Not specified'}</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Notes & Allergies */}
        {activeTab === 'notes' && (
          <div className="space-y-3 text-xs animate-fade-in pt-2">
            <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20">
              <div className="flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300 mb-1">
                <AlertTriangle className="w-4 h-4" />
                <span>Known Medical Allergies</span>
              </div>
              <p className="text-slate-700 dark:text-slate-300">{patientData.allergies || 'No known allergies reported.'}</p>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Initial Medical Notes</span>
              <p className="text-slate-600 dark:text-slate-400">{patientData.medicalNotes || 'No additional medical notes recorded.'}</p>
            </div>
          </div>
        )}

        {/* Tab 4: Visit History (appointments + consultations timeline) */}
        {activeTab === 'visits' && (
          <div className="text-xs animate-fade-in pt-2">
            {history.status === 'error' ? (
              <p className="p-3 text-center text-rose-600 font-semibold">{history.error}</p>
            ) : !history.data ? (
              <p className="p-3 text-center text-slate-400">Loading...</p>
            ) : (
              <PatientHistoryTimeline history={history.data} onDoctorClick={setHistoryDoctor} />
            )}
          </div>
        )}

        {/* Tab 5: Billing History */}
        {activeTab === 'billing' && (
          <div className="space-y-2 text-xs animate-fade-in pt-2">
            <span className="font-bold text-slate-900 dark:text-slate-100">Billing History</span>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <TabStatus state={billsState} emptyText="No bills for this patient." />
              {billsState.data.map((b) => (
                <div key={b._id} className="p-3 flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{b.billNumber}</span>
                    <p className="text-slate-500 mt-0.5">{formatDate(b.createdAt, 'short')}</p>
                  </div>
                  <div className="text-right flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100">₹{money(b.grandTotal)}</span>
                    <Badge variant={paymentStatusVariant(b.paymentStatus)}>{b.paymentStatus}</Badge>
                    {b.status && b.status !== 'Completed' && <Badge variant={billStatusVariant(b.status)}>{b.status}</Badge>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 6: Prescriptions (from the same history request) */}
        {activeTab === 'prescriptions' && (
          <div className="space-y-2 text-xs animate-fade-in pt-2">
            <span className="font-bold text-slate-900 dark:text-slate-100">Issued Prescriptions</span>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              {history.status === 'error' ? (
                <p className="p-3 text-center text-rose-600 font-semibold">{history.error}</p>
              ) : !history.data ? (
                <p className="p-3 text-center text-slate-400">Loading...</p>
              ) : !history.data.access?.clinical ? (
                <p className="p-3 text-center text-slate-400">Prescriptions are visible to clinical staff only.</p>
              ) : prescriptions.length === 0 ? (
                <p className="p-3 text-center text-slate-400">No prescriptions issued.</p>
              ) : (
                prescriptions.map((rx) => (
                  <div key={rx.id} className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {rx.doctor ? `By ${rx.doctor}` : 'Prescription'}
                        {rx.diagnosis && <span className="font-normal text-slate-500 dark:text-slate-400"> · {rx.diagnosis}</span>}
                      </span>
                      <span className="text-[10px] text-slate-400">{histDate(rx.date)}</span>
                    </div>
                    <ul className="mt-1 space-y-0.5 text-slate-600 dark:text-slate-300">
                      {rx.medicines.map((m, i) => (
                        <li key={i}>
                          <span className="font-semibold">{[m.medicineName, m.strength].filter(Boolean).join(' ')}</span>
                          {[m.dosage, m.frequency, m.duration].filter(Boolean).length > 0 && (
                            <span className="text-slate-500 dark:text-slate-400"> — {[m.dosage, m.frequency, m.duration].filter(Boolean).join(', ')}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
      <DoctorHistoryModal isOpen={Boolean(historyDoctor)} onClose={() => setHistoryDoctor(null)} doctor={historyDoctor} />
    </Modal>
  );
};

export default PatientDetailsModal;
