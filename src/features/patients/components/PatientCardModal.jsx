import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Printer, QrCode, IdCard } from 'lucide-react';
import { APP_CONFIG } from '@/constants';
import { BrandLogo } from '@/components/common/BrandLogo';
import { printDocument } from '@/utils/printDocument';
import { getPatientName } from '../utils/patientHelpers';

export const PatientCardModal = ({ isOpen, onClose, patientData }) => {
  if (!patientData) return null;

  const displayName = getPatientName(patientData);
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const handlePrint = () => {
    printDocument(`Patient Card - ${patientData.patientId || ''} ${displayName}`.trim());
  };

  return (
    <Modal
      icon={IdCard}
      isOpen={isOpen}
      onClose={onClose}
      title="Printable Patient Identification Card"
      subtitle="Official Hospital Identification Badge"
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button size="sm" onClick={handlePrint} leftIcon={Printer}>
            Print Card
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Printable Card Container */}
        <div className="printable-area print-slip printable-card border-2 border-primary-600 rounded-2xl bg-gradient-to-br from-slate-900 to-primary-950 text-white p-5 shadow-2xl relative overflow-hidden">
          {/* Subtle Hospital Watermark */}
          <BrandLogo decorative className="absolute -right-8 -bottom-8 w-40 h-40 opacity-10 pointer-events-none" />

          {/* Card Header */}
          <div className="flex items-center justify-between border-b border-primary-500/30 pb-3">
            <div className="flex items-center gap-2">
              <BrandLogo print className="w-9 h-9" />
              <div>
                <h4 className="text-xs font-extrabold tracking-[0.06em] uppercase">{APP_CONFIG.name}</h4>
                <p className="text-[9px] text-primary-300">PATIENT HEALTH CARD</p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary-600/60 border border-primary-400/40">
              {patientData.patientId}
            </span>
          </div>

          {/* Card Body */}
          <div className="grid grid-cols-3 gap-3 my-4 items-center">
            {/* Avatar */}
            <div className="col-span-1 text-center">
              <div className="w-16 h-16 rounded-xl bg-white text-primary-900 font-extrabold text-xl flex items-center justify-center mx-auto shadow-md border-2 border-primary-400">
                {initials}
              </div>
              <span className="text-[9px] font-bold text-primary-300 block mt-1 uppercase">
                {patientData.bloodGroup && patientData.bloodGroup !== 'Unknown' ? `${patientData.bloodGroup} BLOOD` : ''}
              </span>
            </div>

            {/* Patient Meta */}
            <div className="col-span-2 space-y-1 text-xs">
              <h3 className="font-extrabold text-sm text-white leading-tight">
                {displayName}
              </h3>
              <p className="text-[11px] text-slate-300">
                {[patientData.gender, patientData.age !== undefined && patientData.age !== null ? `${patientData.age} Yrs` : null]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
              <p className="text-[11px] text-slate-300 font-mono">
                📱 {patientData.phone}
              </p>
              <p className="text-[10px] text-primary-200 truncate">
                {patientData.address || ''}
              </p>
            </div>
          </div>

          {/* Barcode & Footer */}
          <div className="border-t border-primary-500/30 pt-3 flex items-center justify-between">
            {/* Barcode Visual */}
            <div className="font-mono text-[9px] tracking-widest text-slate-300">
              <div className="h-6 w-32 bg-slate-200/90 rounded flex items-center justify-around px-1 overflow-hidden">
                {Array.from({ length: 24 }).map((_, i) => (
                  <span
                    key={i}
                    className="inline-block bg-slate-900 h-full"
                    style={{ width: i % 3 === 0 ? '3px' : '1px' }}
                  />
                ))}
              </div>
              <span className="block mt-0.5 text-center text-[8px]">{patientData.patientId}</span>
            </div>

            <QrCode className="w-8 h-8 text-primary-300" />
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default PatientCardModal;
