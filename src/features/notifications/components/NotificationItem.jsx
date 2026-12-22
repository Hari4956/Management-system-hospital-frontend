import React from 'react';
import { Mail, MailOpen, X, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import {
  typeIcon,
  relativeTime,
  fullDateTime,
  safeLink,
  SEVERITY_STYLES,
  SEVERITY_BADGE,
  SEVERITY_LABELS,
} from '../utils/notificationUi';

const iconButton =
  'inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50';

/**
 * One notification row. `compact` is the navbar dropdown variant (no actions column).
 */
export const NotificationItem = ({ notification: n, onOpen, onToggleRead, onDismiss, busy = false, compact = false }) => {
  const Icon = typeIcon(n.type);
  const severity = SEVERITY_STYLES[n.severity] ? n.severity : 'info';
  const link = safeLink(n.link);
  const unread = !n.isRead;

  const handleKey = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen?.(n);
    }
  };

  return (
    <li
      role="button"
      tabIndex={0}
      onClick={() => onOpen?.(n)}
      onKeyDown={handleKey}
      aria-label={`${unread ? 'Unread: ' : ''}${n.title}`}
      data-notification-id={n._id}
      data-unread={unread ? 'true' : 'false'}
      className={`group relative flex items-start gap-3 cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 ${
        compact ? 'px-3 py-2.5 rounded-lg' : 'px-4 py-3.5 sm:px-5'
      } ${
        unread
          ? 'bg-primary-50/60 hover:bg-primary-50 dark:bg-primary-950/25 dark:hover:bg-primary-950/40'
          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
      }`}
    >
      {unread && !compact && <span className="absolute left-0 top-3 bottom-3 w-0.5 rounded-r bg-primary-500" aria-hidden="true" />}

      <div className={`relative shrink-0 rounded-xl ring-1 flex items-center justify-center ${compact ? 'w-8 h-8' : 'w-10 h-10'} ${SEVERITY_STYLES[severity]}`}>
        <Icon className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
        {unread && (
          <span
            className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-primary-500 ring-2 ring-white dark:ring-slate-900"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p
            className={`text-sm leading-snug break-words ${
              unread ? 'font-bold text-slate-900 dark:text-slate-50' : 'font-medium text-slate-700 dark:text-slate-300'
            } ${compact ? 'text-xs' : ''}`}
          >
            {n.title}
          </p>
          {!compact && n.severity && n.severity !== 'info' && (
            <Badge variant={SEVERITY_BADGE[severity]} className="text-[10px] px-2 py-0">
              {SEVERITY_LABELS[severity]}
            </Badge>
          )}
        </div>
        {n.message && (
          <p
            className={`mt-0.5 text-slate-500 dark:text-slate-400 break-words ${compact ? 'text-[11px] line-clamp-2' : 'text-xs sm:text-[13px] leading-relaxed'}`}
          >
            {n.message}
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400 dark:text-slate-500">
          <time dateTime={n.createdAt} title={fullDateTime(n.createdAt)}>
            {relativeTime(n.createdAt)}
          </time>
          {!compact && (
            <>
              <span aria-hidden="true">·</span>
              <span>{n.type}</span>
            </>
          )}
          {!compact && link && (
            <span className="inline-flex items-center gap-0.5 font-semibold text-primary-600 dark:text-primary-400 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
              Open <ChevronRight className="w-3 h-3" />
            </span>
          )}
        </div>
      </div>

      {!compact && (
        <div className="flex items-center gap-0.5 shrink-0 sm:opacity-60 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            className={`${iconButton} hover:text-primary-600 dark:hover:text-primary-400`}
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              onToggleRead?.(n);
            }}
            title={unread ? 'Mark as read' : 'Mark as unread'}
            aria-label={unread ? 'Mark as read' : 'Mark as unread'}
          >
            {unread ? <MailOpen className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
          </button>
          <button
            type="button"
            className={`${iconButton} hover:text-rose-600 dark:hover:text-rose-400`}
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              onDismiss?.(n);
            }}
            title="Dismiss"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </li>
  );
};

export default NotificationItem;
