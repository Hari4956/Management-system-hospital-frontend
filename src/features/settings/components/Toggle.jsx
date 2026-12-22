import React from 'react';

/** Accessible on/off switch row used by settings panels. */
export const ToggleRow = ({ label, description, checked, onChange, disabled = false }) => (
  <label
    className={`flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors ${
      disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800'
    }`}
  >
    <div>
      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{label}</span>
      {description && <p className="text-[10px] text-slate-400 mt-0.5">{description}</p>}
    </div>
    <input
      type="checkbox"
      className="sr-only peer"
      checked={!!checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
    />
    <span
      aria-hidden="true"
      className={`relative shrink-0 w-10 h-5 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 ${
        checked ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : ''}`}
      />
    </span>
  </label>
);

export default ToggleRow;
