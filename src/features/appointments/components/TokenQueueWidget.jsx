import React from 'react';
import { Volume2, RotateCcw, Play, Forward } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import PermissionGuard from '@/components/common/PermissionGuard';


export const TokenQueueWidget = ({
  tokenData,
  doctors = [],
  selectedDoctorId,
  onDoctorChange,
  onCallNext,
  onRecall,
  onSkip,
  isLoading = false,
}) => {
  const doctorOptions = [
    { value: 'all', label: 'All Doctors (Combined Queue)' },
    ...doctors.map((d) => ({ value: d._id, label: d.department ? `${d.name} (${d.department})` : d.name })),
  ];

  const currentToken = tokenData?.currentToken;
  const activeAppt = tokenData?.activeAppointment;
  const waitingCount = tokenData?.waitingCount || 0;
  const completedCount = tokenData?.completedCount || 0;
  const waitingQueue = tokenData?.waitingQueue || [];

  const activePatientName = (activeAppt?.patientId && typeof activeAppt.patientId === 'object' && activeAppt.patientId.firstName)
    ? `${activeAppt.patientId.firstName} ${activeAppt.patientId.lastName || ''}`.trim()
    : 'No Active Patient in Consultation';

  return (
    <div className="rounded-2xl border border-primary-200 dark:border-primary-900/60 bg-gradient-to-br from-primary-900/90 to-slate-900 text-white p-5 shadow-xl relative overflow-hidden animate-fade-in">
      {/* Background Pulse Glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-primary-700/40 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-primary-600 text-white shadow-md shadow-primary-500/40">
            <Volume2 className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold tracking-tight">Live Doctor Token Display</h3>
            <p className="text-[10px] text-primary-200">Real-time Patient Flow & Queue Controller</p>
          </div>
        </div>

        {/* Doctor Queue Selector */}
        <div className="w-56 text-xs text-slate-900">
          <Select
            value={selectedDoctorId}
            onChange={(e) => onDoctorChange(e.target.value)}
            options={doctorOptions}
            placeholder=""
          />
        </div>
      </div>

      {/* Token Display Main Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-4 items-center">
        {/* Calling Token Box */}
        <div className="md:col-span-1 flex flex-col items-center justify-center p-4 rounded-xl bg-primary-950/60 border border-primary-500/30 text-center">
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary-300">Currently Calling</span>
          <div className="text-4xl sm:text-5xl font-black tracking-tight text-white my-1 pulse-glow px-4 py-2 rounded-xl bg-primary-600/40">
            {currentToken ? `Token #${currentToken}` : 'Token --'}
          </div>
          <Badge variant={currentToken ? 'success' : 'default'} className="mt-1">
            {currentToken ? 'IN CONSULTATION' : 'QUEUE IDLE'}
          </Badge>
        </div>

        {/* Active Patient Metadata & Actions */}
        <div className="md:col-span-2 space-y-3">
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400">Patient Details</span>
            <h4 className="text-base font-extrabold text-white truncate">{activePatientName}</h4>
            {activeAppt?.patientId && typeof activeAppt.patientId === 'object' && (
              <p className="text-xs text-primary-300 font-mono">
                ID: {activeAppt.patientId.patientId || '—'} • {activeAppt.patientId.gender || '—'}, {activeAppt.patientId.age ?? '—'} Yrs • Blood: {activeAppt.patientId.bloodGroup || '—'}
              </p>
            )}
          </div>

          {/* Queue Controls Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <PermissionGuard permission="appointments.edit">
              <Button
                variant="primary"
                size="sm"
                onClick={onCallNext}
                isLoading={isLoading}
                leftIcon={Play}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Call Next Patient ({waitingCount} Waiting)
              </Button>
            </PermissionGuard>

            <PermissionGuard permission="appointments.edit">
              <Button
                variant="outline"
                size="sm"
                onClick={onRecall}
                isDisabled={!currentToken}
                leftIcon={RotateCcw}
                className="border-primary-400 text-primary-200 hover:bg-primary-900/40"
              >
                Recall Token
              </Button>
            </PermissionGuard>

            <PermissionGuard permission="appointments.edit">
              <Button
                variant="ghost"
                size="sm"
                onClick={onSkip}
                isDisabled={!currentToken}
                leftIcon={Forward}
                className="text-slate-300 hover:bg-slate-800"
              >
                Skip Patient
              </Button>
            </PermissionGuard>
          </div>
        </div>
      </div>

      {/* Waiting List Preview Footer */}
      <div className="border-t border-primary-700/40 pt-3 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
        <div className="flex items-center gap-4 text-primary-200">
          <span>👥 Waiting: <strong className="text-white">{waitingCount}</strong></span>
          <span>✅ Completed Today: <strong className="text-white">{completedCount}</strong></span>
        </div>

        {waitingQueue.length > 0 && (
          <div className="text-[11px] text-primary-300 flex items-center gap-1.5 overflow-x-auto">
            <span>Next Up:</span>
            {waitingQueue.slice(0, 3).map((item) => (
              <span key={item._id} className="px-2 py-0.5 rounded bg-primary-950 border border-primary-800 font-mono font-bold text-white">
                #{item.tokenNumber} {item.patientId?.firstName}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TokenQueueWidget;
