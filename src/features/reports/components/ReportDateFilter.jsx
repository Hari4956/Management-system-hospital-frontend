import React from 'react';
import { Calendar, Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';

export const ReportDateFilter = ({
  activePreset,
  onSelectPreset,
  onExportClick,
  rangeLabel,
}) => {
  const presets = [
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'last7', label: 'Last 7 Days' },
    { id: 'thisMonth', label: 'This Month' },
    { id: 'lastMonth', label: 'Last Month' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      {/* Date Presets */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
        <span className="text-slate-400 font-bold uppercase text-[10px] mr-1 flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5" /> Date Filter:
        </span>

        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelectPreset(p.id)}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
              activePreset === p.id
                ? 'bg-primary-600 text-white font-bold shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            {p.label}
          </button>
        ))}
        {rangeLabel && <span className="text-[10px] text-slate-400 font-mono ml-1">{rangeLabel}</span>}
      </div>

      {/* Export Action Button */}
      <div className="flex items-center gap-2 shrink-0">
        <PermissionGuard permission="reports.export">
          <Button size="sm" onClick={onExportClick} leftIcon={Download}>
            Export Analytics & Reports
          </Button>
        </PermissionGuard>
      </div>
    </div>
  );
};

export default ReportDateFilter;
