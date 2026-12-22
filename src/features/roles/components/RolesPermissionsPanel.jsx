import React, { useMemo, useState } from 'react';
import { ShieldCheck, Plus, Pencil, Copy, Trash2, Info } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import SectionStatus from '@/features/settings/components/SectionStatus';
import roleService from '../services/roleService';
import RoleFormModal from './RoleFormModal';
import { groupPermissions, isFullAccess } from '../utils/permissionGroups';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';

/**
 * Access Control > Roles (needs roles.manage).
 * Admins create roles (e.g. one person who is both receptionist and pharmacist), tick the
 * permissions each role has, and assign the role on the User Access tab.
 * Data is owned by AccessControlPage so all tabs stay in step.
 */
export const RolesPermissionsPanel = ({ roles = [], catalog = [], isLoading = false, loadError = '', onReload }) => {
  // { mode: 'create' | 'edit', role }
  const [editor, setEditor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const visibleKeys = useMemo(
    () => new Set(groupPermissions(catalog).flatMap((g) => g.items.map((i) => i.permissionKey))),
    [catalog]
  );

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await roleService.deleteRole(deleteTarget._id);
      showToast.success(res?.message || 'Role deleted');
      setDeleteTarget(null);
      onReload?.();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to delete role'));
    } finally {
      setIsDeleting(false);
    }
  };

  const duplicate = (role) =>
    setEditor({
      mode: 'create',
      role: {
        roleName: `${role.roleName} Copy`.slice(0, 60),
        description: role.description || '',
        permissions: (role.permissions || []).filter((p) => p !== '*'),
      },
    });

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-sm font-extrabold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary-600" />
            Roles
          </CardTitle>
          <Button size="sm" leftIcon={Plus} onClick={() => setEditor({ mode: 'create', role: null })} isDisabled={isLoading || !!loadError}>
            New Role
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 p-3 rounded-xl bg-primary-50 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-900 text-xs text-primary-900 dark:text-primary-200">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              A user&apos;s menus, pages, actions and alerts all follow the permissions of their role. When one person does two
              jobs (for example receptionist and pharmacist), create a role with both sets of permissions, then assign it on the
              User Access tab. Changes apply to signed-in users within a minute or when they next open the app.
            </p>
          </div>

          <SectionStatus isLoading={isLoading} loadError={loadError} onRetry={onReload} />

          {!isLoading && !loadError && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-3 py-2.5">Role</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Permissions</th>
                    <th className="px-3 py-2.5">Users</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {roles.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-slate-500">No roles found.</td>
                    </tr>
                  )}
                  {roles.map((role) => {
                    const full = isFullAccess(role);
                    const count = (role.permissions || []).filter((p) => visibleKeys.has(p)).length;
                    const users = Number(role.userCount) || 0;
                    const canDelete = !role.isSystemRole && users === 0;
                    return (
                      <tr key={role._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 align-top">
                        <td className="px-3 py-2.5">
                          <p className="font-bold text-slate-900 dark:text-slate-100">{role.roleName}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-md">{role.description}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge variant={role.isSystemRole ? 'default' : 'info'}>{role.isSystemRole ? 'Built-in' : 'Custom'}</Badge>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          {full ? (
                            <Badge variant="danger" dot>Full access</Badge>
                          ) : (
                            <span className="font-mono text-slate-700 dark:text-slate-300">
                              {count} / {visibleKeys.size}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-700 dark:text-slate-300">{users}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="sm" className="p-1" title="Edit permissions" onClick={() => setEditor({ mode: 'edit', role })}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            {!full && (
                              <Button variant="ghost" size="sm" className="p-1" title="Duplicate as a new role" onClick={() => duplicate(role)}>
                                <Copy className="w-3.5 h-3.5" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-rose-600"
                              title={
                                role.isSystemRole
                                  ? 'Built-in roles cannot be deleted'
                                  : users
                                    ? 'Move its users to another role first'
                                    : 'Delete role'
                              }
                              isDisabled={!canDelete}
                              onClick={() => setDeleteTarget(role)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <RoleFormModal
        isOpen={!!editor}
        onClose={() => setEditor(null)}
        mode={editor?.mode}
        role={editor?.role}
        roles={roles}
        catalog={catalog}
        onSaved={onReload}
      />

      <ConfirmationDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isDanger
        isLoading={isDeleting}
        title="Delete Role"
        message={`Delete the role "${deleteTarget?.roleName || ''}"? No users are assigned to it. This cannot be undone.`}
        confirmLabel="Delete Role"
      />
    </>
  );
};

export default RolesPermissionsPanel;
