import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound, ShieldCheck, Grid3X3, UserCog, Users, Layers } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import useAuth from '@/hooks/useAuth';
import roleService from '@/features/roles/services/roleService';
import RolesPermissionsPanel from '@/features/roles/components/RolesPermissionsPanel';
import PermissionMatrix from '@/features/roles/components/PermissionMatrix';
import UserAccessPanel from '@/features/roles/components/UserAccessPanel';
import useActorAccess from '@/features/roles/hooks/useActorAccess';
import { groupPermissions } from '@/features/roles/utils/permissionGroups';
import { getErrorMessage } from '@/utils/apiHelper';

const Stat = ({ icon: Icon, label, value }) => (
  <Card>
    <CardContent className="flex items-center gap-3 py-4">
      <div className="p-2.5 rounded-xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-300">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
        <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">{value}</p>
      </div>
    </CardContent>
  </Card>
);

/**
 * Admin page for permission-based access (route /access-control, needs roles.manage):
 *  - Roles: create, edit, duplicate, delete roles
 *  - Permission Matrix: every permission x every role in one editable grid
 *  - User Access: which role each user has, change it in place, see what it grants
 */
export const AccessControlPage = () => {
  const { role } = useAuth();
  const { canViewUsers } = useActorAccess();
  const [roles, setRoles] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState('roles');
  const [matrixDirty, setMatrixDirty] = useState(false);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const [rolesRes, permsRes] = await Promise.all([roleService.getRoles(), roleService.getPermissions()]);
      setRoles(Array.isArray(rolesRes?.data) ? rolesRes.data : []);
      setCatalog(Array.isArray(permsRes?.data) ? permsRes.data : []);
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Failed to load roles and permissions'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const permCount = groupPermissions(catalog).reduce((n, g) => n + g.items.length, 0);
    return {
      roles: roles.length,
      custom: roles.filter((r) => !r.isSystemRole).length,
      users: roles.reduce((n, r) => n + (Number(r.userCount) || 0), 0),
      permissions: permCount,
    };
  }, [roles, catalog]);

  const tabs = [
    { id: 'roles', label: 'Roles', icon: ShieldCheck },
    { id: 'matrix', label: 'Permission Matrix', icon: Grid3X3, dirty: matrixDirty },
    ...(canViewUsers ? [{ id: 'users', label: 'User Access', icon: UserCog }] : []),
  ];
  const activeTab = tabs.some((t) => t.id === tab) ? tab : 'roles';
  const ready = !isLoading && !loadError;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <KeyRound className="w-6 h-6 text-primary-600" />
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">Access Control</h2>
            {role && <Badge variant="info" dot>{role}</Badge>}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Decide what each role can see and do, and which role each staff member has. Menus, pages, actions and alerts all follow these permissions.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={ShieldCheck} label="Roles" value={isLoading ? '—' : stats.roles} />
        <Stat icon={Layers} label="Custom roles" value={isLoading ? '—' : stats.custom} />
        <Stat icon={Users} label="Users with a role" value={isLoading ? '—' : stats.users} />
        <Stat icon={KeyRound} label="Permissions" value={isLoading ? '—' : stats.permissions} />
      </div>

      <div role="tablist" aria-label="Access control sections" className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/60 w-fit">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                active
                  ? 'bg-white dark:bg-slate-900 text-primary-700 dark:text-primary-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
              {t.dirty && <span className="w-2 h-2 rounded-full bg-amber-500" title="Unsaved changes" />}
            </button>
          );
        })}
      </div>

      {activeTab === 'roles' && (
        <RolesPermissionsPanel roles={roles} catalog={catalog} isLoading={isLoading} loadError={loadError} onReload={load} />
      )}

      {/* Kept mounted while other tabs are open, so unsaved matrix edits are not lost. */}
      {ready && (
        <div className={activeTab === 'matrix' ? '' : 'hidden'}>
          <PermissionMatrix roles={roles} catalog={catalog} onSaved={load} onDirtyChange={setMatrixDirty} />
        </div>
      )}

      {activeTab === 'users' && ready && <UserAccessPanel roles={roles} catalog={catalog} onChanged={load} />}

      {activeTab !== 'roles' && loadError && (
        <p className="text-sm text-rose-600 dark:text-rose-400">{loadError}</p>
      )}
    </div>
  );
};

export default AccessControlPage;
