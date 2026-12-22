import React, { useMemo } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { groupPermissions } from '../profileUtils';

export const PermissionsTab = ({ profile }) => {
  const fullAccess = (profile.permissions || []).includes('*');
  const groups = useMemo(() => groupPermissions(profile), [profile]);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const roleName = profile.role?.roleName || 'User';

  return (
    <div className="space-y-5">
      <Card className="hover:shadow-sm">
        <CardContent className="py-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <span className="p-3 rounded-xl bg-gradient-to-br from-primary-500 to-accent-600 text-white shadow-md shadow-primary-900/20 w-fit">
            <ShieldCheck className="w-6 h-6" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Your role</p>
            <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">{roleName}</h3>
            {profile.role?.description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{profile.role.description}</p>}
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border w-fit ${
              fullAccess
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-950/50 dark:text-primary-300 dark:border-primary-800'
            }`}
          >
            {fullAccess ? 'Full access' : `${total} permission${total === 1 ? '' : 's'} · ${groups.length} module${groups.length === 1 ? '' : 's'}`}
          </span>
        </CardContent>
      </Card>

      {fullAccess ? (
        <Card className="hover:shadow-sm">
          <CardContent className="py-6">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-emerald-900 dark:text-emerald-300">Full access</h4>
                <p className="text-xs text-emerald-800/80 dark:text-emerald-400 mt-0.5">
                  As {roleName}, you can use every module — patients, appointments, consultations, billing, pharmacy, inventory,
                  reports, users and settings — including features added in the future.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : groups.length === 0 ? (
        <EmptyState icon={KeyRound} title="No permissions assigned" description="Your role doesn't grant access to any module yet. Contact your administrator." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {groups.map((g) => (
            <Card key={g.module} className="hover:shadow-sm">
              <CardHeader className="pb-1">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">{g.module}</CardTitle>
                  <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">{g.items.length}</span>
                </div>
                <CardDescription className="sr-only">Permissions for {g.module}</CardDescription>
              </CardHeader>
              <CardContent className="pt-2 flex flex-wrap gap-1.5">
                {g.items.map((it) => (
                  <span
                    key={it.key}
                    title={it.description ? `${it.description} (${it.key})` : it.key}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                    {it.action}
                  </span>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">Permissions come from your role. Ask an administrator if you need more access.</p>
    </div>
  );
};

export default PermissionsTab;
