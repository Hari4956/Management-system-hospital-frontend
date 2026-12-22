import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, Home } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const NotFound = () => {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center p-6 animate-fade-in">
      <div className="p-4 bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 rounded-full mb-4">
        <FileQuestion className="w-12 h-12" />
      </div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">404</h1>
      <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mt-2">Page Not Found</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 mb-6">
        The hospital route or resource you are looking for does not exist or has been moved.
      </p>
      <Link to="/">
        <Button leftIcon={Home}>Return to Hospital Dashboard</Button>
      </Link>
    </div>
  );
};

export default NotFound;
