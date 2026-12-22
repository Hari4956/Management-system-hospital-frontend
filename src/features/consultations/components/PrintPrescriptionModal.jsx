import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Printer, FileText } from 'lucide-react';
import { APP_CONFIG } from '@/constants';
import { BrandLogo } from '@/components/common/BrandLogo';
import { printDocument } from '@/utils/printDocument';
import { formatDate } from '@/utils/dateFormatter';

const DASH = '—';

export const PrintPrescriptionModal = ({ isOpen, onClose, consultationData }) => {
  if (!consultationData) return null;

  const consultation = consultationData.consultation || consultationData;
  const prescription = consultationData.prescription;

  const patient = consultation.patientId && typeof consultation.patientId === 'object' ? consultation.patientId : null;
  const doctor = consultation.doctorId && typeof consultation.doctorId === 'object' ? consultation.doctorId : null;
  const patientName =
    patient?.fullName || `${patient?.firstName || ''} ${patient?.lastName || ''}`.trim() || DASH;
  const patientId = patient?.patientId || DASH;
  const doctorName = doctor?.name || DASH;

  const handlePrint = () => {
    printDocument(`Prescription - ${patientName}${consultation.consultationDate || consultation.createdAt ? ` - ${new Date(consultation.consultationDate || consultation.createdAt).toLocaleDateString('en-IN')}` : ''}`);
  };

  const medicines = prescription?.medicines || consultation.medicines || [];
  const vitals = consultation.vitals || {};
  const hasVitals = ['bp', 'pulse', 'temperature', 'spo2', 'weight'].some((k) => vitals[k]);

  return (
    <Modal
      icon={FileText}
      isOpen={isOpen}
      onClose={onClose}
      title="Printable Rx Clinical Prescription"
      subtitle="Official Medical Prescription Document"
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button size="sm" onClick={handlePrint} leftIcon={Printer}>
            Print Rx Prescription
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Printable Rx Document Container */}
        <div className="printable-area print-sheet printable-rx border-2 border-slate-300 dark:border-slate-700 rounded-2xl bg-white text-slate-900 p-6 shadow-xl space-y-4 text-xs">
          {/* Hospital Header Banner */}
          <div className="flex items-center justify-between border-b-2 border-primary-600 pb-3">
            <div className="flex items-center gap-2.5">
              <BrandLogo print className="w-12 h-12" />
              <div>
                <h3 className="text-base font-extrabold tracking-[0.06em] uppercase text-slate-900">{APP_CONFIG.name}</h3>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-[0.18em]">Medical Prescription</p>
              </div>
            </div>

            <div className="text-right">
              <span className="font-extrabold text-primary-900 block">{doctorName}</span>
              <span className="text-[10px] text-slate-500 font-semibold">{doctor?.department || ''}</span>
            </div>
          </div>

          {/* Patient Info & Vitals Bar */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div>
              <span className="text-slate-400 block">Patient Name</span>
              <span className="font-extrabold text-slate-900">{patientName}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Patient ID</span>
              <span className="font-mono font-bold text-primary-700">{patientId}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Age / Gender</span>
              <span className="font-medium">{patient?.age ?? DASH} Yrs / {patient?.gender || DASH}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Date</span>
              <span className="font-semibold text-slate-800">{consultation.createdAt ? formatDate(consultation.createdAt, 'short') : DASH}</span>
            </div>
          </div>

          {/* Vitals Summary Line */}
          {hasVitals && (
            <div className="flex items-center gap-4 text-[10px] text-slate-600 bg-primary-50/50 p-2 rounded-lg border border-primary-100 font-mono">
              <span><strong>BP:</strong> {vitals.bp || DASH}</span>
              <span><strong>Pulse:</strong> {vitals.pulse || DASH}</span>
              <span><strong>Temp:</strong> {vitals.temperature || DASH}</span>
              <span><strong>SpO2:</strong> {vitals.spo2 || DASH}</span>
              <span><strong>Weight:</strong> {vitals.weight || DASH}</span>
            </div>
          )}

          {/* Diagnosis & Chief Complaint */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-slate-500 uppercase text-[10px]">Chief Complaint:</span>
              <span className="font-medium text-slate-900">{consultation.chiefComplaint || DASH}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-extrabold text-primary-900 uppercase text-[10px]">Diagnosis:</span>
              <span className="font-extrabold text-slate-900 text-xs">{consultation.diagnosis || DASH}</span>
            </div>
          </div>

          {/* Rx Prescribed Medicines Table */}
          <div className="pt-2">
            <div className="flex items-center gap-2 mb-2 font-black text-2xl text-primary-700">
              <span>Rx</span>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Prescribed Medication</span>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-100 font-bold text-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="p-2">#</th>
                    <th className="p-2">Medicine Name</th>
                    <th className="p-2">Dosage</th>
                    <th className="p-2">Frequency</th>
                    <th className="p-2">Timing</th>
                    <th className="p-2">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {medicines.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-3 text-center text-slate-400">No medicines prescribed</td>
                    </tr>
                  )}
                  {medicines.map((m, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="p-2 font-mono font-bold text-slate-400">{i + 1}</td>
                      <td className="p-2 font-bold text-slate-900">
                        {m.medicineName}
                        {m.instructions && <span className="block text-[10px] text-slate-500 italic font-normal">{m.instructions}</span>}
                      </td>
                      <td className="p-2 font-medium">{m.dosage || DASH}</td>
                      <td className="p-2 font-mono font-bold text-emerald-700">{m.frequency || DASH}</td>
                      <td className="p-2 text-slate-600">{m.timing || DASH}</td>
                      <td className="p-2 font-medium">{m.duration || DASH}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Lab Recommendations & Advice */}
          {(consultation.labRecommendations?.length > 0 || consultation.advice) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {consultation.labRecommendations?.length > 0 && (
                <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-200">
                  <span className="font-extrabold text-purple-900 text-[10px] uppercase block mb-1">Recommended Lab Tests</span>
                  <ul className="list-disc list-inside text-[10px] text-slate-700 space-y-0.5 font-medium">
                    {consultation.labRecommendations.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}

              {consultation.advice && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="font-extrabold text-slate-700 text-[10px] uppercase block mb-1">Doctor's Advice</span>
                  <p className="text-[10px] text-slate-600 leading-tight">{consultation.advice}</p>
                </div>
              )}
            </div>
          )}

          {/* Follow Up & Doctor Signature Footer */}
          <div className="border-t border-slate-200 pt-4 flex items-end justify-between">
            <div>
              {consultation.followUp?.required && (
                <div className="p-2 rounded-lg bg-primary-50 border border-primary-200 inline-block text-[10px]">
                  <span className="font-bold text-primary-900 block">📅 Next Follow-Up Visit:</span>
                  <span className="font-bold text-slate-900">{formatDate(consultation.followUp.date, 'medium')}</span>
                  {consultation.followUp.remarks && <span className="block text-slate-500 italic">{consultation.followUp.remarks}</span>}
                </div>
              )}
            </div>

            {/* Doctor Signature Box */}
            <div className="text-center w-40">
              <div className="h-10 border-b border-slate-400 border-dashed mb-1 flex items-end justify-center">
                <span className="font-serif italic text-primary-900 font-bold text-sm">{doctor?.name || ''}</span>
              </div>
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Doctor's Signature</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default PrintPrescriptionModal;
