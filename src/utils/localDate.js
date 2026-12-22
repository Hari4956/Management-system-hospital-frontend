/**
 * Local calendar dates as YYYY-MM-DD.
 *
 * Never use `new Date().toISOString().slice(0, 10)` for "today": toISOString() is UTC, so in
 * India (UTC+5:30) it returns YESTERDAY's date between midnight and 5:29 am.
 */
const pad = (n) => String(n).padStart(2, '0');

export const toLocalIsoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayIso = () => toLocalIsoDate(new Date());

export const addDaysIso = (days, from = new Date()) =>
  toLocalIsoDate(new Date(from.getFullYear(), from.getMonth(), from.getDate() + days));
