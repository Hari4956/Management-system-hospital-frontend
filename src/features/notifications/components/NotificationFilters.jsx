import React from 'react';
import { Search, RotateCcw, X } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { NOTIFICATION_TYPES, SEVERITIES, SEVERITY_LABELS, STATUS_TABS } from '../utils/notificationUi';

const fieldLabel = 'block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5';

/**
 * Filters bar: status tabs (with counts), type / severity selects (with counts),
 * date range, debounced search box (debouncing is owned by the page) and reset.
 */
export const NotificationFilters = ({ filters, counts, searchInput, onSearchInput, onChange, onReset, hasActiveFilters }) => {
  const byType = counts?.byType || {};
  const bySeverity = counts?.bySeverity || {};
  const statusCount = { all: counts?.total, unread: counts?.unread, read: counts?.read };

  const typeOptions = [
    { value: 'all', label: 'All types' },
    ...NOTIFICATION_TYPES.map((t) => ({ value: t, label: counts ? `${t} (${byType[t] || 0})` : t })),
  ];
  const severityOptions = [
    { value: 'all', label: 'All severities' },
    ...SEVERITIES.map((s) => ({ value: s, label: counts ? `${SEVERITY_LABELS[s]} (${bySeverity[s] || 0})` : SEVERITY_LABELS[s] })),
  ];

  return (
    <Card className="p-4 hover:shadow-sm space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div
          role="tablist"
          aria-label="Filter by status"
          className="inline-flex w-full sm:w-auto p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60"
        >
          {STATUS_TABS.map((tab) => {
            const active = filters.status === tab.value;
            const n = statusCount[tab.value];
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                data-status-tab={tab.value}
                onClick={() => onChange({ status: tab.value })}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
                {n !== undefined && (
                  <span
                    className={`min-w-[20px] px-1.5 rounded-full text-[10px] font-bold leading-[18px] ${
                      active
                        ? tab.value === 'unread' && n > 0
                          ? 'bg-primary-600 text-white dark:bg-primary-500 dark:text-slate-950'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        : 'bg-slate-200/70 text-slate-500 dark:bg-slate-700/60 dark:text-slate-400'
                    }`}
                  >
                    {n}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => onSearchInput(e.target.value)}
            placeholder="Search title or message..."
            aria-label="Search notifications"
            maxLength={100}
            className="block w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-9 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 [&::-webkit-search-cancel-button]:hidden"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchInput('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] gap-3 items-end">
        <div>
          <label className={fieldLabel} htmlFor="notif-type">Type</label>
          <Select id="notif-type" value={filters.type} onChange={(e) => onChange({ type: e.target.value })} options={typeOptions} placeholder="" />
        </div>
        <div>
          <label className={fieldLabel} htmlFor="notif-severity">Severity</label>
          <Select
            id="notif-severity"
            value={filters.severity}
            onChange={(e) => onChange({ severity: e.target.value })}
            options={severityOptions}
            placeholder=""
          />
        </div>
        <div>
          <label className={fieldLabel} htmlFor="notif-from">From</label>
          <Input
            id="notif-from"
            type="date"
            value={filters.from}
            max={filters.to || undefined}
            onChange={(e) => onChange({ from: e.target.value })}
          />
        </div>
        <div>
          <label className={fieldLabel} htmlFor="notif-to">To</label>
          <Input id="notif-to" type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => onChange({ to: e.target.value })} />
        </div>
        <Button
          variant="outline"
          onClick={onReset}
          isDisabled={!hasActiveFilters}
          leftIcon={RotateCcw}
          className="w-full sm:col-span-2 lg:col-span-1 lg:w-auto"
        >
          Reset
        </Button>
      </div>
    </Card>
  );
};

export default NotificationFilters;
