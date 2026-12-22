import {
  Bell,
  Pill,
  CalendarClock,
  CreditCard,
  Stethoscope,
  PackageCheck,
  DatabaseBackup,
  ShieldAlert,
  Megaphone,
  CalendarOff,
  CalendarCog,
  ClipboardList,
} from 'lucide-react';

export const NOTIFICATION_TYPES = [
  'Low Stock Alert',
  'Medicine Expiry Alert',
  'Pending Payments',
  'Follow-up Reminder',
  'New Prescription',
  'Purchase Completed',
  'Backup Completed',
  'Doctor Leave',
  'Schedule Updated',
  'System Errors',
  'General',
];

export const SEVERITIES = ['info', 'success', 'warning', 'critical'];

export const SEVERITY_LABELS = { info: 'Info', success: 'Success', warning: 'Warning', critical: 'Critical' };

export const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
];

export const TYPE_ICONS = {
  'Low Stock Alert': Pill,
  'Medicine Expiry Alert': CalendarClock,
  'Pending Payments': CreditCard,
  'Follow-up Reminder': Stethoscope,
  'New Prescription': ClipboardList,
  'Purchase Completed': PackageCheck,
  'Backup Completed': DatabaseBackup,
  'Doctor Leave': CalendarOff,
  'Schedule Updated': CalendarCog,
  'System Errors': ShieldAlert,
  General: Megaphone,
};

export const typeIcon = (type) => TYPE_ICONS[type] || Bell;

/** Icon chip colours per severity (light + dark). */
export const SEVERITY_STYLES = {
  info: 'bg-accent-50 text-accent-600 ring-accent-100 dark:bg-accent-950/50 dark:text-accent-300 dark:ring-accent-900/60',
  success: 'bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900/60',
  warning: 'bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900/60',
  critical: 'bg-rose-50 text-rose-600 ring-rose-100 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-900/60',
};

/** Badge variant (components/ui/Badge) per severity. */
export const SEVERITY_BADGE = { info: 'info', success: 'success', warning: 'warning', critical: 'danger' };

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "just now", "5 min ago", "3 h ago", "Yesterday", "4 days ago", then a date. */
export const relativeTime = (value, now = Date.now()) => {
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return '';
  const diff = Math.max(0, now - t);
  if (diff < MINUTE) return 'just now';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)} min ago`;
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return `${h} hour${h === 1 ? '' : 's'} ago`;
  }
  const days = Math.floor(diff / DAY);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const fullDateTime = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Group (already date-sorted) notifications into Today / Yesterday / This week / Earlier. */
export const groupByDate = (items, now = new Date()) => {
  const today = startOfDay(now);
  const yesterday = today - DAY;
  const weekAgo = today - 6 * DAY;
  const groups = [
    { key: 'today', label: 'Today', items: [] },
    { key: 'yesterday', label: 'Yesterday', items: [] },
    { key: 'week', label: 'This week', items: [] },
    { key: 'earlier', label: 'Earlier', items: [] },
  ];
  items.forEach((n) => {
    const t = new Date(n.createdAt).getTime();
    if (t >= today) groups[0].items.push(n);
    else if (t >= yesterday) groups[1].items.push(n);
    else if (t >= weekAgo) groups[2].items.push(n);
    else groups[3].items.push(n);
  });
  return groups.filter((g) => g.items.length);
};

/** Only in-app paths are navigable. */
export const safeLink = (link) => (typeof link === 'string' && link.startsWith('/') && !link.startsWith('//') ? link : '');
