import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { UserCog, Search, Eye } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import userService from '@/features/users/services/userService';
import useActorAccess from '../hooks/useActorAccess';
import { groupPermissions, actionLabel, isFullAccess } from '../utils/permissionGroups';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';

const PAGE_SIZE = 20;

const roleIdOf = (u) => String((u.roleId && typeof u.roleId === 'object' ? u.roleId._id : u.roleId) || '');

/** Read-only list of what a role lets its users do, grouped by module. */
const EffectiveAccessModal = ({ user, role, catalog, onClose }) => {
  const groups = useMemo(() => groupPermissions(catalog), [catalog]);
  const perms = new Set(role?.permissions || []);
  const full = isFullAccess(role);
  const granted = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => perms.has(i.permissionKey)) }))
    .filter((g) => g.items.length);
  return (
    <Modal
      isOpen={!!user}
      onClose={onClose}
      icon={Eye}
      title={`Access: ${user?.name || ''}`}
      subtitle={role ? `Through the ${role.roleName} role` : 'No role assigned'}
      maxWidth="max-w-2xl"
      confirmDiscard={false}
      footer={
        <Button size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      {full ? (
        <p className="text-sm text-slate-700 dark:text-slate-300">
          <Badge variant="danger" dot>Full access</Badge> This user can see and do everything in the system.
        </p>
      ) : granted.length === 0 ? (
        <p className="text-sm text-slate-500">This role has no permissions.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {granted.map(({ module, items }) => (
            <div key={module} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-1.5">{module}</p>
              <div className="flex flex-wrap gap-1.5">
                {items.map((i) => (
                  <Badge key={i.permissionKey} variant="info" title={i.description}>
                    {actionLabel(i.permissionKey)}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
};

/**
 * Who has which role. Changing a user's role here changes their access (menus, pages,
 * actions and alerts) within about a minute, without signing them out.
 */
export const UserAccessPanel = ({ roles = [], catalog = [], onChanged }) => {
  const { myId, canEditUsers, canAssignRole, actorIsSuper } = useActorAccess();
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [pendingChange, setPendingChange] = useState(null); // { user, role }
  const [isSaving, setIsSaving] = useState(false);
  const [viewing, setViewing] = useState(null);

  const roleById = useMemo(() => new Map(roles.map((r) => [String(r._id), r])), [roles]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debounced, roleFilter]);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const res = await userService.getUsers({
        page,
        limit: PAGE_SIZE,
        search: debounced || undefined,
        role: roleFilter !== 'all' ? roleFilter : undefined,
        sortBy: 'name',
        sortOrder: 'asc',
      });
      setUsers(Array.isArray(res?.data) ? res.data : []);
      const m = res?.meta || {};
      setMeta({ page: m.page || page, totalPages: m.totalPages || 1, total: m.total ?? 0 });
    } catch (error) {
      setUsers([]);
      setLoadError(getErrorMessage(error, 'Failed to load users'));
    } finally {
      setIsLoading(false);
    }
  }, [page, debounced, roleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  /** Why this user's role can't be changed by me ('' when it can). */
  const lockReason = (u) => {
    if (!canEditUsers) return 'You need the "Edit user account" permission to change roles.';
    if (String(u._id) === myId) return 'You cannot change your own role.';
    if (isFullAccess(roleById.get(roleIdOf(u))) && !actorIsSuper) return 'Only a full administrator can change an administrator.';
    return '';
  };

  const confirmChange = async () => {
    if (!pendingChange) return;
    const { user, role } = pendingChange;
    setIsSaving(true);
    try {
      await userService.updateUser(user._id, { roleId: role._id });
      showToast.success(`${user.name} is now ${role.roleName}`);
      setPendingChange(null);
      load();
      onChanged?.();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to change role'));
    } finally {
      setIsSaving(false);
    }
  };

  const roleOptions = (u) =>
    roles.map((r) => ({
      value: String(r._id),
      label: r.roleName,
      disabled: String(r._id) !== roleIdOf(u) && !canAssignRole(r),
    }));

  const pendingFrom = pendingChange ? roleById.get(roleIdOf(pendingChange.user)) : null;

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle className="text-sm font-extrabold flex items-center gap-2">
            <UserCog className="w-4 h-4 text-primary-600" />
            User Access
          </CardTitle>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <div className="sm:w-64">
              <Input id="ua-search" leftIcon={Search} placeholder="Search name, email, ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="sm:w-48">
              <Select
                id="ua-role"
                aria-label="Filter by role"
                placeholder=""
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                options={[{ value: 'all', label: 'All roles' }, ...roles.map((r) => ({ value: r.roleName, label: r.roleName }))]}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2.5">User</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 min-w-52">Role</th>
                  <th className="px-3 py-2.5 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-slate-500">Loading users...</td>
                  </tr>
                )}
                {!isLoading && loadError && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-rose-600 dark:text-rose-400">{loadError}</td>
                  </tr>
                )}
                {!isLoading && !loadError && users.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-slate-500">No users found.</td>
                  </tr>
                )}
                {!isLoading &&
                  users.map((u) => {
                    const lock = lockReason(u);
                    const current = roleIdOf(u);
                    const active = String(u.status || '').toLowerCase() === 'active';
                    return (
                      <tr key={u._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-2.5">
                          <p className="font-bold text-slate-900 dark:text-slate-100">
                            {u.name}
                            {String(u._id) === myId && <span className="ml-1.5 text-[10px] font-semibold text-primary-600">(you)</span>}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {u.employeeId ? `${u.employeeId} · ` : ''}
                            {u.email}
                          </p>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge variant={active ? 'success' : 'default'} dot>{u.status || '—'}</Badge>
                        </td>
                        <td className="px-3 py-2.5" title={lock || undefined}>
                          <Select
                            id={`ua-role-${u._id}`}
                            aria-label={`Role for ${u.name}`}
                            placeholder={current ? '' : 'No role'}
                            className="py-1.5 text-xs"
                            value={current}
                            disabled={!!lock || isSaving}
                            onChange={(e) => {
                              const role = roleById.get(e.target.value);
                              if (role && e.target.value !== current) setPendingChange({ user: u, role });
                            }}
                            options={roleOptions(u)}
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <Button variant="ghost" size="sm" leftIcon={Eye} onClick={() => setViewing(u)}>
                            View
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          {meta.totalPages > 1 && (
            <Pagination currentPage={meta.page} totalPages={meta.totalPages} totalItems={meta.total} itemsPerPage={PAGE_SIZE} onPageChange={setPage} />
          )}
        </CardContent>
      </Card>

      <ConfirmationDialog
        isOpen={!!pendingChange}
        onClose={() => setPendingChange(null)}
        onConfirm={confirmChange}
        isLoading={isSaving}
        title="Change Role"
        message={
          pendingChange
            ? `Change ${pendingChange.user.name} from ${pendingFrom?.roleName || 'no role'} to ${pendingChange.role.roleName}? Their menus, pages and alerts will follow the new role within about a minute.`
            : ''
        }
        confirmLabel="Change Role"
      />

      <EffectiveAccessModal
        user={viewing}
        role={viewing ? roleById.get(roleIdOf(viewing)) : null}
        catalog={catalog}
        onClose={() => setViewing(null)}
      />
    </>
  );
};

export default UserAccessPanel;
