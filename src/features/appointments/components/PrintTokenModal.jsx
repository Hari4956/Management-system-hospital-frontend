import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Printer, Ticket } from 'lucide-react';
import { APP_CONFIG } from '@/constants';
import { BrandLogo } from '@/components/common/BrandLogo';
import { printDocument } from '@/utils/printDocument';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const Row = ({ label, children }) => (
  <div className="flex items-baseline justify-between gap-3 py-[1.6mm] border-b border-dotted border-slate-300 last:border-0">
    <span className="text-[8.5pt] text-slate-500 shrink-0">{label}</span>
    <span className="text-[9.5pt] font-semibold text-slate-900 text-right min-w-0 break-words">{children}</span>
  </div>
);

/**
 * OPD queue token printed on A6 (105 × 148 mm, portrait).
 * The on-screen preview is drawn at true A6 size, so it matches the printout.
 */
export const PrintTokenModal = ({ isOpen, onClose, appointmentData }) => {
  if (!appointmentData) return null;

  const patient =
    appointmentData.patientId && typeof appointmentData.patientId === 'object' ? appointmentData.patientId : null;
  const doctor =
    appointmentData.doctorId && typeof appointmentData.doctorId === 'object' ? appointmentData.doctorId : null;
  const patientName =
    patient?.fullName || `${patient?.firstName || ''} ${patient?.lastName || ''}`.trim() || '—';
  const patientMeta = [patient?.patientId, patient?.gender, patient?.age || patient?.age === 0 ? `${patient.age} yrs` : null]
    .filter(Boolean)
    .join(' · ');
  const doctorName = doctor?.name || '—';
  const department = appointmentData.department || doctor?.department || '';
  const priority = appointmentData.priority || 'Normal';
  const urgent = priority !== 'Normal';
  const issuedAt = new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true });

  const handlePrint = () => {
    printDocument(`Token ${appointmentData.tokenNumber ?? ''} - ${patientName}`);
  };

  return (
    <Modal
      icon={Ticket}
      isOpen={isOpen}
      onClose={onClose}
      title={`Token #${appointmentData.tokenNumber ?? '—'}`}
      subtitle="A6 token slip (105 × 148 mm). Choose A6 paper in the print dialog if your printer asks."
      maxWidth="max-w-lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button size="sm" onClick={handlePrint} leftIcon={Printer} data-autofocus>
            Print A6 Token
          </Button>
        </>
      }
    >
      {/* Grey desk behind the card, like a print preview */}
      <div className="-mx-5 sm:-mx-6 -my-5 px-3 py-6 bg-slate-100 dark:bg-slate-950/60 overflow-x-auto">
        <div
          className="printable-area print-a6 mx-auto bg-white text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.12),0_10px_28px_-10px_rgba(15,23,42,0.3)] ring-1 ring-slate-200 flex flex-col overflow-hidden"
          style={{ width: '105mm', height: '148mm', padding: '7mm 8mm 6mm' }}
        >
          {/* Header */}
          <header className="flex items-center gap-[3mm] pb-[3mm] border-b-2 border-primary-600">
            <BrandLogo print className="w-[13mm] h-[13mm]" />
            <div className="min-w-0">
              <p className="text-[11pt] font-extrabold uppercase tracking-[0.05em] leading-tight">{APP_CONFIG.name}</p>
              <p className="text-[7.5pt] font-semibold uppercase tracking-[0.22em] text-slate-500 mt-[0.6mm]">OPD Queue Token</p>
            </div>
          </header>

          {/* Token number */}
          <section className="flex flex-col items-center justify-center text-center py-[3mm]">
            <p className="text-[8pt] font-bold uppercase tracking-[0.2em] text-slate-500">Your token number</p>
            <p className="font-black leading-none text-primary-700 tabular-nums mt-[1.5mm]" style={{ fontSize: '58pt' }}>
              {appointmentData.tokenNumber ?? '—'}
            </p>
            <div className="mt-[2mm] flex items-center gap-[2mm]">
              <span className="rounded-full border border-slate-300 px-[2.5mm] py-[0.6mm] text-[8pt] font-semibold text-slate-700">
                {appointmentData.visitType === 'Follow-up' ? 'Follow-up' : 'New visit'}
              </span>
              <span
                className={`rounded-full px-[2.5mm] py-[0.6mm] text-[8pt] font-bold ${
                  urgent ? 'bg-rose-600 text-white' : 'border border-slate-300 text-slate-700'
                }`}
              >
                {priority}
              </span>
            </div>
          </section>

          {/* Details */}
          <section className="rounded-[2mm] border border-slate-300 px-[3mm] py-[1mm]">
            <Row label="Patient">
              {patientName}
              {patientMeta && <span className="block text-[7.5pt] font-normal font-mono text-slate-600">{patientMeta}</span>}
            </Row>
            <Row label="Doctor">
              {doctorName}
              {department && <span className="block text-[7.5pt] font-normal text-slate-600">{department}</span>}
            </Row>
            <Row label="Date">{fmtDate(appointmentData.appointmentDate)}</Row>
            <Row label="Time slot">{appointmentData.appointmentTime || '—'}</Row>
          </section>

          {/* Footer (pinned to the bottom of the card) */}
          <footer className="mt-auto pt-[3mm] text-center">
            <p className="text-[8pt] text-slate-700 leading-snug">
              Please wait in the lobby until your token number is called.
              <br />
              Keep this slip for consultation and billing.
            </p>
            <div className="mt-[2.5mm] pt-[2mm] border-t border-dashed border-slate-300 flex items-center justify-between text-[7pt] text-slate-500 font-mono">
              <span>{appointmentData.appointmentId || ''}</span>
              <span>Issued {issuedAt}</span>
            </div>
          </footer>
        </div>
      </div>
    </Modal>
  );
};

export default PrintTokenModal;
