import React from 'react';

/**
 * 12-hour time picker: [hour] : [minute] [AM/PM].
 * The value in and out is 24-hour "HH:mm" (e.g. "17:30"), so it works with stored data,
 * but people always see and pick AM/PM — whatever their computer's clock setting is.
 */
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

const split = (value) => {
  const [h, m] = String(value || '09:00').split(':').map(Number);
  const hh = Number.isFinite(h) ? h : 9;
  const mm = Number.isFinite(m) ? m : 0;
  return { hour12: hh % 12 === 0 ? 12 : hh % 12, minute: mm, pm: hh >= 12 };
};

const join = (hour12, minute, pm) => {
  let h = hour12 % 12;
  if (pm) h += 12;
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

const base =
  'h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed';

export const TimeSelect = ({ value, onChange, disabled, label = 'Time' }) => {
  const { hour12, minute, pm } = split(value);
  // Keep an existing off-grid minute (e.g. 07) selectable.
  const minutes = MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute].sort((a, b) => a - b);

  return (
    <span className="inline-flex items-center gap-1" role="group" aria-label={label}>
      <select
        aria-label={`${label} hour`}
        className={`${base} pl-2 pr-1 w-[3.6rem]`}
        value={hour12}
        disabled={disabled}
        onChange={(e) => onChange(join(Number(e.target.value), minute, pm))}
      >
        {HOURS.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
      <span className="text-slate-400 font-semibold" aria-hidden="true">:</span>
      <select
        aria-label={`${label} minutes`}
        className={`${base} pl-2 pr-1 w-[3.6rem]`}
        value={minute}
        disabled={disabled}
        onChange={(e) => onChange(join(hour12, Number(e.target.value), pm))}
      >
        {minutes.map((m) => (
          <option key={m} value={m}>
            {String(m).padStart(2, '0')}
          </option>
        ))}
      </select>
      <select
        aria-label={`${label} AM or PM`}
        className={`${base} pl-2 pr-1 w-[4.1rem] font-semibold`}
        value={pm ? 'PM' : 'AM'}
        disabled={disabled}
        onChange={(e) => onChange(join(hour12, minute, e.target.value === 'PM'))}
      >
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </span>
  );
};

export default TimeSelect;
