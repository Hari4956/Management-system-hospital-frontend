import React from 'react';
import { Loader2 } from 'lucide-react';

export const Loader = ({ fullPage = false, label = 'Loading...', size = 'md' }) => {
  const sizeMap = {
    sm: 'w-5 h-5',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3">
      <Loader2 className={`${sizeMap[size]} text-primary-600 dark:text-primary-400 animate-spin`} />
      {label && <p className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</p>}
    </div>
  );

  if (fullPage) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800">
          {spinner}
        </div>
      </div>
    );
  }

  return <div className="py-8 flex justify-center">{spinner}</div>;
};

export default Loader;
