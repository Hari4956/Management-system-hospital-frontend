import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck, ShieldAlert, Plus, Lock } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import useAuth from '@/hooks/useAuth';
import roleService from '../services/roleService';
import { groupPermissions, actionLabel, isFullAccess } from '../utils/permissionGroups';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';

/** Checkbox that can show the "some selected" (indeterminate) state. */
const Check = ({ checked, indeterminate = false, disabled, onChange, label, className = '' }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate && !checked;
  }, [indeterminate, checked]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      className={`w-4 h-4 shrink-0 rounded border-slate-300 dark:border-slate-600 accent-primary-600 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      checked={!!checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
    />
  );
};

/**
 * Create or edit a role and its permissions.
 *
 * mode 'create': `role` may carry a template ({ roleName, description, permissions }) e.g. when duplicating.
 * mode 'edit'  : `role` is the saved role; its name is fixed (other code refers to roles by name).
 */
export const RoleFormModal = ({ isOpen, onClose, mode = 'create', role = null, roles = [], catalog = [], onSaved }) => {
  const { user, permissions: actorPermissions } = useAuth();
  const actorIsSuper = (actorPermissions || []).includes('*');
  const actorPerms = useMemo(() => new Set(actorPermissions || []), [actorPermissions]);

  const isEdit = mode === 'edit' && !!role?._id;
  const isAdminRole = isEdit && role.roleName === 'Admin';
  const isOwnRole = isEdit && user?.roleId && String(user.roleId) === String(role._id);
  // Same rules the server enforces (roleController): explain them up front instead of failing on save.
  const lockedReason = !isEdit
    ? ''
    : isFullAccess(role) && !actorIsSuper
      ? 'Only a full administrator can change an administrator role.'
      : isOwnRole && !actorIsSuper
        ? 'You cannot change the permissions of your own role.'
        : '';

  const [roleName, setRoleName] = useState('');
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [fullAccess, setFullAccess] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const perms = Array.isArray(role?.permissions) ? role.permissions : [];
    setRoleName(role?.roleName || '');
    setDescription(role?.description || '');
    setFullAccess(perms.includes('*') || isAdminRole);
    setSelected(new Set(perms.filter((p) => p !== '*')));
    setErrors({});
  }, [isOpen, role, isAdminRole]);

  const groups = useMemo(() => groupPermissions(catalog), [catalog]);
  const visibleKeys = useMemo(() => groups.flatMap((g) => g.items.map((i) => i.permissionKey)), [groups]);
  const selectedVisible = visibleKeys.filter((k) => selected.has(k)).length;

  /** A non-super actor may only hand out permissions they hold themselves. */
  const canGrant = (key) => actorIsSuper || actorPerms.has(key);
  const readOnly = !!lockedReason || isSaving;

  const toggle = (key, on) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  };

  const toggleModule = (items, on) => {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const { permissionKey } of items) {
        if (!canGrant(permissionKey)) continue;
        if (on) next.add(permissionKey);
        else next.delete(permissionKey);
      }
      return next;
    });
  };

  /** Merge another role's permissions in: the quick way to build a combined role. */
  const addFromRole = (source) => {
    const keys = (source.permissions || []).filter((k) => k !== '*' && canGrant(k));
    setSelected((prev) => new Set([...prev, ...keys]));
  };

  const copyableRoles = roles.filter((r) => !isFullAccess(r) && (!isEdit || String(r._id) !== String(role._id)));

  const validate = () => {
    const e = {};
    if (!isEdit) {
      const name = roleName.trim();
      if (!name) e.roleName = 'Role name is required';
      else if (name.length > 60) e.roleName = 'Role name must be at most 60 characters';
      else if (roles.some((r) => r.roleName.toLowerCase() === name.toLowerCase())) e.roleName = 'A role with this name already exists';
    }
    if (!description.trim()) e.description = 'Description is required';
    if (!fullAccess && selected.size === 0) e.permissions = 'Select at least one permission';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();
    if (readOnly || !validate()) return;
    const permissions = fullAccess ? ['*'] : [...selected];
    setIsSaving(true);
    try {
      const res = isEdit
        ? await roleService.updateRole(role._id, { description: description.trim(), permissions })
        : await roleService.createRole({ roleName: roleName.trim(), description: description.trim(), permissions });
      showToast.success(res?.message || (isEdit ? 'Role updated' : 'Role created'));
      onSaved?.(res?.data);
      onClose();
    } catch (error) {
      showToast.error(getErrorMessage(error, isEdit ? 'Failed to update role' : 'Failed to create role'));
    } finally {
      setIsSaving(false);
    }
  };

  const title = isEdit ? `Edit Role: ${role.roleName}` : 'New Role';

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSaving ? () => {} : onClose}
      icon={ShieldCheck}
      title={title}
      subtitle={isEdit ? 'Choose what users with this role can see and do' : 'Create a role and choose what its users can see and do'}
      maxWidth="max-w-4xl"
      footer={
        <div className="flex w-full flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {fullAccess ? 'Full access: every permission' : `${selectedVisible} of ${visibleKeys.length} permissions selected`}
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" size="sm" onClick={onClose} isDisabled={isSaving}>
              Cancel
            </Button>
            {!lockedReason && (
              <Button size="sm" type="submit" form="role-form" isLoading={isSaving}>
                {isEdit ? 'Save Changes' : 'Create Role'}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <form id="role-form" onSubmit={handleSubmit} className="space-y-5">
        {lockedReason && (
          <div className="flex items-center gap-2 p-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-xs text-amber-900 dark:text-amber-200">
            <Lock className="w-4 h-4 shrink-0" />
            {lockedReason}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Role Name"
            id="role-name"
            value={roleName}
            onChange={(e) => setRoleName(e.target.value)}
            placeholder="e.g. Receptionist & Pharmacist"
            maxLength={60}
            disabled={isEdit || readOnly}
            error={errors.roleName}
            helperText={isEdit ? 'Role names cannot be changed.' : undefined}
          />
          <Textarea
            label="Description"
            id="role-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What this role is for"
            maxLength={300}
            disabled={readOnly}
            error={errors.description}
          />
        </div>

        {actorIsSuper && (
          <label
            className={`flex items-start gap-3 p-3 rounded-xl border ${
              fullAccess
                ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            } ${isAdminRole || readOnly ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}
          >
            <Check
              label="Full access"
              checked={fullAccess}
              disabled={isAdminRole || readOnly}
              onChange={setFullAccess}
              className="mt-0.5"
            />
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                Full access (administrator)
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isAdminRole
                  ? 'The Admin role always has full access.'
                  : 'Every permission, including ones added in future updates. Give this only to administrators.'}
              </p>
            </div>
          </label>
        )}

        {!fullAccess && (
          <>
            {!readOnly && copyableRoles.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Add permissions from a role</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 -mt-1">
                  For a person who does two jobs, add both roles, e.g. Receptionist and Pharmacist.
                </p>
                <div className="flex flex-wrap gap-2">
                  {copyableRoles.map((r) => (
                    <Button key={r._id} variant="outline" size="sm" leftIcon={Plus} onClick={() => addFromRole(r)}>
                      {r.roleName}
                    </Button>
                  ))}
                  {selected.size > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
                      Clear all
                    </Button>
                  )}
                </div>
              </div>
            )}

            {errors.permissions && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errors.permissions}</p>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {groups.map(({ module, items }) => {
                const grantable = items.filter((i) => canGrant(i.permissionKey));
                const onCount = items.filter((i) => selected.has(i.permissionKey)).length;
                const allOn = grantable.length > 0 && grantable.every((i) => selected.has(i.permissionKey));
                return (
                  <fieldset key={module} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                    <legend className="sr-only">{module}</legend>
                    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                      <label className="flex items-center gap-2 text-xs font-extrabold text-slate-800 dark:text-slate-200 cursor-pointer">
                        <Check
                          label={`All ${module} permissions`}
                          checked={allOn}
                          indeterminate={onCount > 0}
                          disabled={readOnly || grantable.length === 0}
                          onChange={(on) => toggleModule(items, on)}
                        />
                        {module}
                      </label>
                      <Badge variant={onCount ? 'info' : 'default'}>
                        {onCount}/{items.length}
                      </Badge>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map((p) => {
                        const allowed = canGrant(p.permissionKey);
                        return (
                          <label
                            key={p.permissionKey}
                            title={allowed ? p.permissionKey : 'You can only grant permissions you hold yourself'}
                            className={`flex items-start gap-2.5 px-3 py-2 ${
                              readOnly || !allowed ? 'cursor-not-allowed opacity-70' : 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <Check
                              label={p.permissionKey}
                              checked={selected.has(p.permissionKey)}
                              disabled={readOnly || !allowed}
                              onChange={(on) => toggle(p.permissionKey, on)}
                              className="mt-0.5"
                            />
                            <span className="min-w-0">
                              <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">{actionLabel(p.permissionKey)}</span>
                              <span className="block text-[11px] text-slate-500 dark:text-slate-400">{p.description}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          </>
        )}
      </form>
    </Modal>
  );
};

export default RoleFormModal;
