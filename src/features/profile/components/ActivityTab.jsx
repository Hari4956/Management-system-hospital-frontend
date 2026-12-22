import React from 'react';
import { Activity, AlertTriangle, KeyRound, LogIn, LogOut, RefreshCw, UserPen } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/utils/dateFormatter';
import { describeUserAgent, timeAgo } from '../profileUtils';

const iconFor = (action = '') => {
  if (/^login/i.test(action)) return { Icon: LogIn, tone: 'bg-primary-100 text-primary-700 dark:bg-primary-950/70 dark:text-primary-300' };
  if (/signed out|logout/i.test(action)) return { Icon: LogOut, tone: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' };
  if (/password change failed/i.test(action)) return { Icon: AlertTriangle, tone: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300' };
  if (/password/i.test(action)) return { Icon: KeyRound, tone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300' };
  if (/profile/i.test(action)) return { Icon: UserPen, tone: 'bg-accent-100 text-accent-700 dark:bg-accent-950/70 dark:text-accent-300' };
  return { Icon: Activity, tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300' };
};

export const ActivityTab = ({ state, onRetry }) => {
  const { loading, error, data } = state;
  const items = data?.items || [];

  return (
    <Card className="hover:shadow-sm">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Your latest sign-ins, account changes and actions recorded in the audit log.</CardDescription>
          </div>
          <Button variant="ghost" size="sm" leftIcon={RefreshCw} onClick={onRetry} isDisabled={loading} aria-label="Refresh activity">
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading && !data ? (
          <ul className="space-y-5" aria-busy="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="flex gap-3">
                <Skeleton className="w-8 h-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-1/3" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </li>
            ))}
          </ul>
        ) : error ? (
          <div className="flex flex-col items-center text-center py-8 gap-3">
            <AlertTriangle className="w-8 h-8 text-rose-500" />
            <p className="text-sm text-slate-700 dark:text-slate-300">{error}</p>
            <Button size="sm" variant="outline" leftIcon={RefreshCw} onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState icon={Activity} title="No activity yet" description="Actions you take in the system will appear here." />
        ) : (
          <ol className="relative" data-testid="activity-list">
            {items.map((it, idx) => {
              const { Icon, tone } = iconFor(it.action);
              const device = describeUserAgent(it.userAgent);
              return (
                <li key={it._id} className="relative flex gap-3 pb-5 last:pb-0">
                  {idx < items.length - 1 && <span className="absolute left-4 top-9 bottom-0 w-px bg-slate-200 dark:bg-slate-800" aria-hidden="true" />}
                  <span className={`relative z-10 flex items-center justify-center w-8 h-8 rounded-full shrink-0 ${tone}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {it.action}
                        <span className="ml-2 align-middle px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {it.module}
                        </span>
                      </p>
                      <time className="text-xs text-slate-500 dark:text-slate-400" dateTime={it.createdAt} title={formatDate(it.createdAt, 'datetime')}>
                        {timeAgo(it.createdAt)}
                      </time>
                    </div>
                    {it.description && <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 break-words">{it.description}</p>}
                    {(device || it.ip || !it.byMe) && (
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                        {[!it.byMe ? `by ${it.actorName}` : null, device, it.ip ? `IP ${it.ip}` : null].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivityTab;
