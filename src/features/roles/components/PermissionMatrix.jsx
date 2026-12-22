import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Grid3X3, Search, Lock, Save, Undo2, Check as CheckIcon } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import roleService from '../services/roleService';
import useActorAccess from '../hooks/useActorAccess';
import { groupPermissions, actionLabel, isFullAccess } from '../utils/permissionGroups';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';

const Box = ({ checked, indeterminate = false, disabled, onChange, label, changed = false }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate && !checked;
  }, [indeterminate, checked]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      className={`w-4 h-4 rounded accent-primary-600 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
        changed ? 'outline-2 outline-offset-2 outline-amber-500' : ''
      }`}
      checked={!!checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
    />
  );
};

/**
 * Roles x permissions grid. Edits are kept as pending changes (desired on/off per role and
 * key) on top of the saved roles, so a reload of the roles never loses unsaved work, and
 * "Save" sends one update per changed role.
 */
export const PermissionMatrix = ({ roles = [], catalog = [], onSaved, onDirtyChange }) => {
  const { canGrant, roleLockReason } = useActorAccess();
  const [query, setQuery] = useState('');
  // roleId -> Map(permissionKey -> desired boolean)
  const [changes, setChanges] = useState(() => new Map());
  const [isSaving, setIsSaving] = useState(false);

  const groups = useMemo(() => groupPermissions(catalog), [catalog]);
  const savedSets = useMemo(() => new Map(roles.map((r) => [String(r._id), new Set(r.permissions || [])])), [roles]);

  const isOn = (role, key) => {
    const c = changes.get(String(role._id));
    if (c && c.has(key)) return c.get(key);
    return savedSets.get(String(role._id))?.has(key) || false;
  };

  // Only changes that still differ from the saved role count (a reload may have made some moot).
  const pending = useMemo(() => {
    const out = [];
    for (const role of roles) {
      const c = changes.get(String(role._id));
      if (!c) continue;
      const saved = savedSets.get(String(role._id)) || new Set();
      const diff = [...c.entries()].filter(([k, v]) => saved.has(k) !== v);
      if (diff.length) out.push({ role, diff });
    }
    return out;
  }, [changes, roles, savedSets]);
  const changeCount = pending.reduce((n, p) => n + p.diff.length, 0);

  useEffect(() => {
    onDirtyChange?.(changeCount > 0);
  }, [changeCount, onDirtyChange]);

  // Warn before closing/reloading the tab with unsaved changes.
  useEffect(() => {
    if (!changeCount) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changeCount]);

  const setMany = (role, keys, on) => {
    setChanges((prev) => {
      const next = new Map(prev);
      const id = String(role._id);
      const c = new Map(next.get(id) || []);
      const saved = savedSets.get(id) || new Set();
      for (const key of keys) {
        if (!canGrant(key)) continue;
        if (saved.has(key) === on) c.delete(key);
        else c.set(key, on);
      }
      if (c.size) next.set(id, c);
      else next.delete(id);
      return next;
    });
  };

  const q = query.trim().toLowerCase();
  const visibleGroups = useMemo(() => {
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        items: g.module.toLowerCase().includes(q)
          ? g.items
          : g.items.filter((i) => i.permissionKey.includes(q) || (i.description || '').toLowerCase().includes(q)),
      }))
      .filter((g) => g.items.length);
  }, [groups, q]);

  const handleSave = async () => {
    // A role left with nothing would lock its users out of everything; make that explicit.
    const emptied = pending.filter(({ role }) => {
      const id = String(role._id);
      const c = changes.get(id) || new Map();
      const saved = savedSets.get(id) || new Set();
      const keys = new Set([...saved, ...c.keys()]);
      return ![...keys].some((k) => (c.has(k) ? c.get(k) : saved.has(k)));
    });
    if (emptied.length) {
      showToast.error(`${emptied.map((p) => p.role.roleName).join(', ')} would have no permissions. Keep at least one.`);
      return;
    }

    setIsSaving(true);
    const failed = [];
    const savedIds = [];
    for (const { role } of pending) {
      const id = String(role._id);
      const c = changes.get(id) || new Map();
      const next = new Set(savedSets.get(id) || []); // keeps keys the grid doesn't show
      for (const [k, v] of c.entries()) {
        if (v) next.add(k);
        else next.delete(k);
      }
      try {
        await roleService.updateRole(role._id, { permissions: [...next] });
        savedIds.push(id);
      } catch (error) {
        failed.push(`${role.roleName}: ${getErrorMessage(error, 'save failed')}`);
      }
    }
    setChanges((prev) => {
      const nextMap = new Map(prev);
      savedIds.forEach((id) => nextMap.delete(id));
      return nextMap;
    });
    setIsSaving(false);
    if (savedIds.length) showToast.success(`Saved permissions for ${savedIds.length} role${savedIds.length === 1 ? '' : 's'}`);
    if (failed.length) showToast.error(failed.join(' · '));
    onSaved?.();
  };

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <CardTitle className="text-sm font-extrabold flex items-center gap-2">
          <Grid3X3 className="w-4 h-4 text-primary-600" />
          Permission Matrix
        </CardTitle>
        <div className="w-full sm:w-72">
          <Input
            id="matrix-search"
            leftIcon={Search}
            placeholder="Filter permissions or modules..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tick what each role may do. Module rows switch a whole module on or off. Changed boxes are outlined until you save.
        </p>

        <div className="overflow-auto max-h-[65vh] rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs border-separate border-spacing-0">
            <thead className="sticky top-0 z-20">
              <tr>
                <th className="sticky left-0 z-30 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-left font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 min-w-56">
                  Permission
                </th>
                {roles.map((role) => {
                  const lock = roleLockReason(role);
                  return (
                    <th
                      key={role._id}
                      title={lock || role.description}
                      className="bg-slate-50 dark:bg-slate-800 px-2 py-2.5 text-center font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 min-w-24"
                    >
                      <span className="inline-flex items-center gap-1">
                        {lock && <Lock className="w-3 h-3 text-slate-400" />}
                        {role.roleName}
                      </span>
                      {isFullAccess(role) && (
                        <span className="block mt-1">
                          <Badge variant="danger">Full access</Badge>
                        </span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visibleGroups.length === 0 && (
                <tr>
                  <td colSpan={roles.length + 1} className="px-3 py-6 text-center text-slate-500">
                    No permissions match &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              )}
              {visibleGroups.map(({ module, items }) => (
                <React.Fragment key={module}>
                  <tr>
                    <td className="sticky left-0 z-10 bg-primary-50 dark:bg-primary-950/60 px-3 py-2 font-extrabold text-primary-900 dark:text-primary-200 border-b border-slate-200 dark:border-slate-800">
                      {module}
                    </td>
                    {roles.map((role) => {
                      const full = isFullAccess(role);
                      const locked = !!roleLockReason(role) || isSaving;
                      const grantable = items.filter((i) => canGrant(i.permissionKey));
                      const onCount = items.filter((i) => isOn(role, i.permissionKey)).length;
                      return (
                        <td key={role._id} className="bg-primary-50 dark:bg-primary-950/60 text-center border-b border-slate-200 dark:border-slate-800">
                          {full ? (
                            <CheckIcon className="w-4 h-4 mx-auto text-rose-500" aria-label="Full access" />
                          ) : (
                            <Box
                              label={`${role.roleName}: all ${module}`}
                              checked={grantable.length > 0 && grantable.every((i) => isOn(role, i.permissionKey))}
                              indeterminate={onCount > 0}
                              disabled={locked || grantable.length === 0}
                              onChange={(on) => setMany(role, items.map((i) => i.permissionKey), on)}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  {items.map((p) => (
                    <tr key={p.permissionKey} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 px-3 py-2 pl-6 border-b border-slate-100 dark:border-slate-800">
                        <span className="block font-bold text-slate-800 dark:text-slate-200">{actionLabel(p.permissionKey)}</span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400" title={p.permissionKey}>
                          {p.description}
                        </span>
                      </td>
                      {roles.map((role) => {
                        const full = isFullAccess(role);
                        const lock = roleLockReason(role);
                        const allowed = canGrant(p.permissionKey);
                        const on = isOn(role, p.permissionKey);
                        const saved = savedSets.get(String(role._id))?.has(p.permissionKey) || false;
                        return (
                          <td
                            key={role._id}
                            title={lock || (!allowed ? 'You can only grant permissions you hold yourself' : `${role.roleName}: ${p.permissionKey}`)}
                            className={`text-center border-b border-slate-100 dark:border-slate-800 ${
                              on !== saved ? 'bg-amber-50 dark:bg-amber-950/40' : 'bg-white dark:bg-slate-900'
                            }`}
                          >
                            {full ? (
                              <CheckIcon className="w-4 h-4 mx-auto text-rose-500/70" aria-label="Full access" />
                            ) : (
                              <Box
                                label={`${role.roleName}: ${p.permissionKey}`}
                                checked={on}
                                changed={on !== saved}
                                disabled={!!lock || !allowed || isSaving}
                                onChange={(v) => setMany(role, [p.permissionKey], v)}
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className={`text-xs ${changeCount ? 'font-bold text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'}`}>
            {changeCount
              ? `${changeCount} unsaved change${changeCount === 1 ? '' : 's'} in ${pending.map((p) => p.role.roleName).join(', ')}`
              : 'No unsaved changes'}
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" size="sm" leftIcon={Undo2} isDisabled={!changeCount || isSaving} onClick={() => setChanges(new Map())}>
              Discard
            </Button>
            <Button size="sm" leftIcon={Save} isDisabled={!changeCount} isLoading={isSaving} onClick={handleSave}>
              Save Changes
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PermissionMatrix;
