/**
 * Display name for a patient record. The server exposes a virtual `fullName`,
 * but populated sub-documents may only carry firstName / lastName.
 */
export const getPatientName = (p, fallback = '') => {
  if (!p || typeof p !== 'object') return fallback;
  const name = p.fullName || [p.firstName, p.lastName].filter(Boolean).join(' ');
  return name || fallback;
};

export default getPatientName;

/** True when the allergies field records an actual allergy (not "None", "Nil", "NKA", "N/A", ...). */
export const hasRealAllergies = (text) => {
  const t = String(text || '').trim();
  if (!t) return false;
  return !/^(none|nil|no|na|n\/a|nka|nkda|-|no known( drug)? allerg(y|ies)( reported)?)\.?$/i.test(t);
};
