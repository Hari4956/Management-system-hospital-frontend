import React, { useState } from 'react';
import { History, RefreshCw } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { DoctorHistoryModal } from '@/features/users/components/DoctorHistoryModal';
import { PatientHistoryTimeline, usePatientHistory } from './PatientHistoryTimeline';
import { getPatientName } from '../utils/patientHelpers';

/** Full appointment + consultation history for one patient, in its own popup. */
export const PatientHistoryModal = ({ isOpen, onClose, patient }) => {
  const patientId = patient?._id;
  const history = usePatientHistory(patientId, { enabled: isOpen });
  const [doctor, setDoctor] = useState(null);

  if (!patient) return null;
  const p = history.data?.patient || patient;
  const name = getPatientName(p, 'Patient');

  return (
    <>
      <Modal
        icon={History}
        isOpen={isOpen}
        onClose={onClose}
        title={`${name} — visit history`}
        subtitle={[p.patientId, p.gender, p.age ? `${p.age} yrs` : null, p.phone].filter(Boolean).join(' · ')}
        maxWidth="max-w-3xl"
        footer={
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        }
      >
        {history.status === 'error' ? (
          <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
            <span>{history.error}</span>
            <Button size="sm" variant="outline" onClick={history.reload} leftIcon={RefreshCw}>
              Retry
            </Button>
          </div>
        ) : !history.data ? (
          <div className="h-64 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
        ) : (
          <PatientHistoryTimeline history={history.data} onDoctorClick={setDoctor} />
        )}
      </Modal>
      <DoctorHistoryModal isOpen={Boolean(doctor)} onClose={() => setDoctor(null)} doctor={doctor} />
    </>
  );
};

export default PatientHistoryModal;
