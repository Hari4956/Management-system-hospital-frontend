import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Sparkles, Clock } from 'lucide-react';
import { money } from '@/features/patients/utils/listHelpers';

export const ProcedureDetailsModal = ({ isOpen, onClose, procedureData }) => {
  if (!procedureData) return null;

  const price = Number(procedureData.price) || 0;
  const gst = Number(procedureData.gst) || 0;
  const totalWithGst = price + (price * gst) / 100;

  return (
    <Modal
      icon={Sparkles}
      isOpen={isOpen}
      onClose={onClose}
      title={`Procedure Details - ${procedureData.procedureName}`}
      subtitle={`Procedure ID: ${procedureData.procedureId}`}
      maxWidth="max-w-xl"
      footer={
        <Button size="sm" onClick={onClose}>
          Close Details
        </Button>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary-600 text-white font-extrabold flex items-center justify-center shrink-0 shadow-md">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{procedureData.procedureName}</h3>
                <Badge variant={procedureData.status === 'Active' ? 'success' : 'danger'} dot>
                  {procedureData.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Category: <strong className="text-slate-800 dark:text-slate-200">{procedureData.category}</strong>
                {procedureData.department ? ` • ${procedureData.department}` : ''}
              </p>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold text-right border border-emerald-200 dark:border-emerald-800">
            ₹{money(price)}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Base Price</span>
            <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">₹{money(price)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">GST Rate</span>
            <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{gst}%</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Total incl. GST</span>
            <p className="text-sm font-extrabold text-primary-600 dark:text-primary-400">₹{money(totalWithGst)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Duration</span>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {procedureData.durationMinutes ?? 30} min
            </p>
          </div>
        </div>

        {procedureData.description && (
          <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 font-bold block">Description / Clinical Protocol</span>
            <p className="text-slate-700 dark:text-slate-300">{procedureData.description}</p>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ProcedureDetailsModal;
