/**
 * Show 24-hour "HH:mm" times the way people read them: "9:00 AM", "5:30 PM".
 * (Times are still stored as "HH:mm".)
 */
export const to12h = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return String(hhmm || '');
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

/** { start, end } -> "9:00 AM – 1:00 PM" */
export const shiftRange = (s) => `${to12h(s.start)} – ${to12h(s.end)}`;

/** [{start,end},...] -> "9:00 AM – 1:00 PM, 5:00 PM – 8:00 PM" */
export const shiftsText = (shifts = []) => shifts.map(shiftRange).join(', ');

/** Appointment slot "06:30 PM" / "6:30 pm" -> "18:30" (null when unreadable). */
export const slotToHHmm = (slot) => {
  const m = String(slot || '').trim().match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])$/);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
};

/** "18:30" -> "06:30 PM" (the format appointments are stored in). */
export const hhmmToSlot = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
