/**
 * Pure helpers shared by the profile tabs.
 */

export const PROFILE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'edit', label: 'Edit profile' },
  { id: 'security', label: 'Security' },
  { id: 'permissions', label: 'Permissions' },
  { id: 'activity', label: 'Activity' },
];

export const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'].map((g) => ({ value: g, label: g }));

export const isDoctorRole = (profile) => String(profile?.role?.roleName || profile?.role || '').toLowerCase() === 'doctor';

export const getInitials = (name = '') =>
  name
    .replace(/^(dr|mr|mrs|ms)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || 'U';

/** Optional fields that count toward "profile completeness". */
export const completenessFields = (profile) => {
  const fields = [
    { key: 'profilePhoto', label: 'Profile photo' },
    { key: 'gender', label: 'Gender' },
    { key: 'dateOfBirth', label: 'Date of birth' },
    { key: 'address', label: 'Address' },
    { key: 'qualification', label: 'Qualification' },
    { key: 'bio', label: 'Short bio' },
    { key: 'emergencyContactName', label: 'Emergency contact name' },
    { key: 'emergencyContactPhone', label: 'Emergency contact phone' },
  ];
  if (isDoctorRole(profile)) {
    fields.push({ key: 'specialization', label: 'Specialization' }, { key: 'registrationNumber', label: 'Medical registration no.' });
  }
  return fields;
};

export const getCompleteness = (profile) => {
  const fields = completenessFields(profile);
  const missing = fields.filter((f) => !profile?.[f.key]);
  const percent = fields.length ? Math.round(((fields.length - missing.length) / fields.length) * 100) : 100;
  return { percent, missing, total: fields.length };
};

const titleCase = (s) => s.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** "patients.view" -> { module: 'Patients', action: 'View' }; uses server module names when known. */
export const groupPermissions = (profile) => {
  const keys = profile?.permissions || [];
  const details = new Map((profile?.permissionDetails || []).map((d) => [d.key, d]));
  const groups = new Map();
  for (const key of keys) {
    if (key === '*') continue;
    const [mod, ...rest] = key.split('.');
    const d = details.get(key);
    const moduleName = d?.module || titleCase(mod || 'General');
    const action = titleCase(rest.join(' ') || key);
    if (!groups.has(moduleName)) groups.set(moduleName, []);
    groups.get(moduleName).push({ key, action, description: d?.description || '' });
  }
  return [...groups.entries()]
    .map(([module, items]) => ({ module, items }))
    .sort((a, b) => a.module.localeCompare(b.module));
};

/** Password policy mirrored from the server (POST /auth/change-password). */
export const passwordRules = (password, { email = '', currentPassword = '' } = {}) => {
  const local = String(email).split('@')[0].toLowerCase();
  return [
    { id: 'len', label: 'At least 8 characters', ok: password.length >= 8 },
    { id: 'upper', label: 'An uppercase letter (A-Z)', ok: /[A-Z]/.test(password) },
    { id: 'lower', label: 'A lowercase letter (a-z)', ok: /[a-z]/.test(password) },
    { id: 'digit', label: 'A number (0-9)', ok: /\d/.test(password) },
    {
      id: 'email',
      label: 'Does not contain your email name',
      ok: !!password && !(local.length >= 3 && password.toLowerCase().includes(local)),
    },
    { id: 'diff', label: 'Different from your current password', ok: !!password && password !== currentPassword },
  ];
};

/** 0-4 strength score with label + bar colour. */
export const passwordStrength = (password) => {
  if (!password) return { score: 0, label: 'Enter a password', color: 'bg-slate-300 dark:bg-slate-700' };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  score = Math.min(4, Math.max(1, score - (password.length < 8 ? 1 : 0)));
  const map = {
    1: { label: 'Weak', color: 'bg-rose-500' },
    2: { label: 'Fair', color: 'bg-amber-500' },
    3: { label: 'Good', color: 'bg-primary-500' },
    4: { label: 'Strong', color: 'bg-emerald-500' },
  };
  return { score, ...map[score] };
};

const rtf = typeof Intl !== 'undefined' && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' }) : null;

/** "3 minutes ago", "yesterday", "2 months ago". */
export const timeAgo = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diff = (date.getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 45) return 'just now';
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, secs] of units) {
    if (abs >= secs || unit === 'minute') {
      const v = Math.round(diff / secs);
      return rtf ? rtf.format(v, unit) : `${Math.abs(v)} ${unit}${Math.abs(v) === 1 ? '' : 's'} ago`;
    }
  }
  return '';
};

/** Very small UA summary: "Chrome on Windows". */
export const describeUserAgent = (ua = '') => {
  if (!ua) return '';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
      ? 'Opera'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Safari\//.test(ua)
            ? 'Safari'
            : /node|undici|curl|axios/i.test(ua)
              ? 'API client'
              : 'Browser';
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
      ? 'Android'
      : /iPhone|iPad/.test(ua)
        ? 'iOS'
        : /Mac OS X/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : '';
  return os ? `${browser} on ${os}` : browser;
};

/** yyyy-mm-dd for <input type="date">. */
export const toDateInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

/** Resize an image File to a square JPEG data URL (keeps uploads far below the 300 KB limit). */
export const imageFileToDataUrl = (file, size = 256) =>
  new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) {
      reject(new Error('Choose a PNG, JPEG, WebP or GIF image'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Image is too large (max 8 MB before resizing)'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image'));
    };
    img.src = url;
  });
