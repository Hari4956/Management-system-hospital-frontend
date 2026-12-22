import React from 'react';
import { Button } from '@/components/ui/Button';

/** Small loading / error banner shared by settings panels. */
export const SectionStatus = ({ isLoading, loadError, onRetry }) => {
  if (isLoading) {
    return <p className="text-xs text-slate-500 dark:text-slate-400">Loading saved settings...</p>;
  }
  if (loadError) {
    return (
      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
        <span>{loadError}</span>
        <Button size="sm" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  }
  return null;
};

export default SectionStatus;
