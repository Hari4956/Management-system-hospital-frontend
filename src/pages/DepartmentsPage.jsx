import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, Search, Edit2, Trash2, Power, Users as UsersIcon, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import departmentService from '@/features/departments/services/departmentService';
import DepartmentFormModal from '@/features/departments/components/DepartmentFormModal';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';
import { formatDate } from '@/utils/dateFormatter';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
];

export const DepartmentsPage = () => {
  const [departments, setDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState('all');

  const [formTarget, setFormTarget] = useState(null); // null closed, {} new, dept to edit
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setListError(null);
    try {
      const res = await departmentService.getDepartments({ withCounts: true });
      setDepartments(Array.isArray(res?.data) ? res.data : []);
    } catch (error) {
      setListError(getErrorMessage(error, 'Failed to load departments'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      all: departments.length,
      Active: departments.filter((d) => d.status === 'Active').length,
      Inactive: departments.filter((d) => d.status !== 'Active').length,
      staff: departments.reduce((n, d) => n + (d.userCount || 0), 0),
    }),
    [departments]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return departments.filter(
      (d) =>
        (statusTab === 'all' || d.status === statusTab) &&
        (!q || d.name.toLowerCase().includes(q) || (d.description || '').toLowerCase().includes(q))
    );
  }, [departments, search, statusTab]);

  const existingNames = useMemo(() => departments.map((d) => d.name.toLowerCase()), [departments]);
  const editing = formTarget && formTarget._id ? formTarget : null;

  const handleSave = async (data) => {
    setIsSaving(true);
    try {
      const res = editing
        ? await departmentService.updateDepartment(editing._id, data)
        : await departmentService.createDepartment(data);
      showToast.success(res?.message || (editing ? 'Department updated' : 'Department added'));
      setFormTarget(null);
      await load();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to save department'));
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (dept) => {
    const status = dept.status === 'Active' ? 'Inactive' : 'Active';
    setBusyId(dept._id);
    try {
      await departmentService.updateDepartment(dept._id, { status });
      showToast.success(`${dept.name} is now ${status}`);
      await load();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to change status'));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    try {
      await departmentService.deleteDepartment(deleteTarget._id);
      showToast.success(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
      await load();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to delete department'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">Departments</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            The departments staff can be assigned to. Doctors&rsquo; departments also appear on their appointments.
          </p>
        </div>
        <Button size="sm" leftIcon={Plus} onClick={() => setFormTarget({})}>
          Add Department
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Departments</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{counts.all}</h3>
            </div>
            <div className="p-2.5 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-xl">
              <Building2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Active</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{counts.Active}</h3>
            </div>
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <Power className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Staff Assigned</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{counts.staff}</h3>
            </div>
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 rounded-xl">
              <UsersIcon className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
        <div className="w-full sm:w-72">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search departments..." leftIcon={Search} />
        </div>
        <div className="flex items-center gap-1.5">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setStatusTab(t.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                statusTab === t.value
                  ? 'bg-primary-600 border-primary-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {t.label} ({counts[t.value]})
            </button>
          ))}
        </div>
        <div className="sm:ml-auto">
          <Button variant="ghost" size="sm" leftIcon={RefreshCw} onClick={load} isDisabled={isLoading}>
            Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-center">Staff</th>
                  <th className="px-4 py-3 text-center">Appointments</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && departments.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading departments...</td>
                  </tr>
                )}
                {!isLoading && listError && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-rose-600 dark:text-rose-400">{listError}</td>
                  </tr>
                )}
                {!isLoading && !listError && visible.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      {departments.length === 0 ? 'No departments yet. Add your first department.' : 'No departments match your search.'}
                    </td>
                  </tr>
                )}
                {visible.map((d) => {
                  const isActive = d.status === 'Active';
                  const staff = d.userCount || 0;
                  return (
                    <tr key={d._id} data-dept={d.name} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 dark:text-slate-100">{d.name}</div>
                        {d.description && <div className="text-slate-500 dark:text-slate-400 mt-0.5 max-w-md truncate" title={d.description}>{d.description}</div>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {staff > 0 ? (
                          <Link
                            to={`/users?department=${encodeURIComponent(d.name)}`}
                            className="font-bold text-primary-600 dark:text-primary-400 hover:underline"
                            title={`View staff in ${d.name}`}
                          >
                            {staff}
                          </Link>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-300">{d.appointmentCount || 0}</td>
                      <td className="px-4 py-3">
                        <Badge variant={isActive ? 'success' : 'danger'} dot>
                          {isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{d.updatedAt ? formatDate(d.updatedAt) : '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setFormTarget(d)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950"
                            title="Edit / rename"
                            aria-label={`Edit ${d.name}`}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStatus(d)}
                            disabled={busyId === d._id}
                            className={`p-1.5 rounded-lg disabled:opacity-50 ${
                              isActive
                                ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950'
                                : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950'
                            }`}
                            title={isActive ? 'Deactivate (hide for new staff)' : 'Activate'}
                            aria-label={isActive ? `Deactivate ${d.name}` : `Activate ${d.name}`}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(d)}
                            disabled={staff > 0}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-slate-500"
                            title={staff > 0 ? `${staff} staff member(s) are in this department. Move them first, or deactivate it.` : 'Delete'}
                            aria-label={`Delete ${d.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <DepartmentFormModal
        isOpen={!!formTarget}
        onClose={() => !isSaving && setFormTarget(null)}
        onSubmit={handleSave}
        initialData={editing}
        existingNames={existingNames}
        isLoading={isSaving}
      />

      <ConfirmationDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Department"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? It will no longer be offered for staff.${
                deleteTarget.appointmentCount ? ` Its ${deleteTarget.appointmentCount} past appointment(s) keep the name.` : ''
              }`
            : ''
        }
        confirmLabel="Delete"
        isDanger
        isLoading={isSaving}
      />
    </div>
  );
};

export default DepartmentsPage;
