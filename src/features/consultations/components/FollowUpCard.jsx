import React from 'react';
import { Calendar } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { addDaysIso, todayIso } from '@/utils/localDate';

export const FollowUpCard = ({ followUp, onChange }) => {
  const handleToggleRequired = (e) => {
    const isReq = e.target.checked;
    onChange({
      ...followUp,
      required: isReq,
      date: isReq ? followUp.date || addDaysIso(7) : null,
    });
  };

  const handleFieldChange = (field, value) => {
    onChange({
      ...followUp,
      [field]: value,
    });
  };

  const todayStr = todayIso();

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-primary-600 dark:text-primary-400" />
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Follow-Up Visit Scheduling
          </h4>
        </div>

        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={followUp.required}
            onChange={handleToggleRequired}
            className="rounded text-primary-600 focus:ring-primary-500"
          />
          <span>Schedule Follow-Up Visit</span>
        </label>
      </div>

      {followUp.required && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs animate-fade-in pt-1">
          <Input
            label="Follow-Up Date *"
            type="date"
            min={todayStr}
            value={followUp.date ? followUp.date.slice(0, 10) : ''}
            onChange={(e) => handleFieldChange('date', e.target.value)}
            leftIcon={Calendar}
          />

          <Textarea
            label="Follow-Up Instructions / Remarks"
            placeholder="e.g. Review lab test reports and check blood pressure"
            rows={2}
            value={followUp.remarks || ''}
            onChange={(e) => handleFieldChange('remarks', e.target.value)}
          />
        </div>
      )}
    </div>
  );
};

export default FollowUpCard;
