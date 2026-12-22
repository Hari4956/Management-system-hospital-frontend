import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldQuestion } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';

export const ForgotPasswordPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 relative">
      <div className="w-full max-w-md space-y-6 animate-fade-in">
        <Card className="shadow-2xl shadow-slate-900/10 dark:shadow-black/40 hover:shadow-2xl">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-slate-900 dark:text-white">Forgot Your Password?</CardTitle>
            <CardDescription>
              Self-service password reset is not available.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="p-4 bg-slate-50 border border-slate-200 dark:bg-slate-800/60 dark:border-slate-700 rounded-xl text-center space-y-2">
              <ShieldQuestion className="w-8 h-8 text-primary-600 dark:text-primary-400 mx-auto" />
              <p className="text-sm text-slate-700 dark:text-slate-200">
                Contact your administrator to reset your password.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                An administrator can set a new password for you from the Users page.
              </p>
            </div>
          </CardContent>
          <CardFooter className="justify-center border-t border-slate-200 dark:border-slate-800">
            <Link to="/login" className="inline-flex items-center text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline gap-1.5">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Sign In</span>
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
