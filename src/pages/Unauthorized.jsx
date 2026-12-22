import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Home } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import useAuth from '@/hooks/useAuth';

export const Unauthorized = () => {
  const { role } = useAuth();

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center p-6 animate-fade-in">
      <div className="p-4 bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-full mb-4">
        <ShieldAlert className="w-12 h-12" />
      </div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">403</h1>
      <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mt-2">Access Forbidden</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-1 mb-6">
        Your current account role <span className="font-bold text-rose-600 dark:text-rose-400">[{role}]</span> does not possess the required RBAC permission key to access this hospital route.
      </p>
      <div className="flex items-center gap-3">
        <Link to="/">
          <Button leftIcon={Home} size="sm">
            Return to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default Unauthorized;
