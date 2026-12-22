import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  Layers,
  Eye,
  Edit2,
  Trash2,
  Lock,
  ArrowUpDown,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import PermissionGuard from '@/components/common/PermissionGuard';
import useAuth from '@/hooks/useAuth';
import procedureService from '@/features/procedures/services/procedureService';
import departmentService from '@/features/departments/services/departmentService';
import ProcedureFilters from '@/features/procedures/components/ProcedureFilters';
import ProcedureFormModal from '@/features/procedures/components/ProcedureFormModal';
import ProcedureDetailsModal from '@/features/procedures/components/ProcedureDetailsModal';
import { showToast } from '@/utils/toastUtility';
import { useDebouncedValue, useLatestRequest, errorText, money } from '@/features/patients/utils/listHelpers';

const DEFAULT_CATEGORIES = [
  'Aesthetic Dermatology',
  'Laser Therapy',
  'Injectables',
  'Hair Restoration',
  'Minor Surgery',
  'Diagnostics',
  'General',
];

export const ProceduresPage = () => {
  const { role } = useAuth();
  const [procedures, setProcedures] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [departments, setDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedProcForEdit, setSelectedProcForEdit] = useState(null);
  const [selectedProcForView, setSelectedProcForView] = useState(null);
  const [selectedProcForDelete, setSelectedProcForDelete] = useState(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [loadError, setLoadError] = useState('');

  const debouncedSearch = useDebouncedValue(searchQuery, 300);
  const listReq = useLatestRequest();

  const resetToFirstPage = () => setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));

  // Load categories & active departments
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [catRes, deptRes] = await Promise.allSettled([
          procedureService.getCategories(),
          departmentService.getDepartments({ status: 'Active' }),
        ]);
        if (!active) return;
        if (catRes.status === 'fulfilled' && catRes.value?.success && Array.isArray(catRes.value.data)) {
          setCategories((prev) => Array.from(new Set([...prev, ...catRes.value.data])));
        }
        if (deptRes.status === 'fulfilled' && deptRes.value?.success && Array.isArray(deptRes.value.data)) {
          setDepartments(deptRes.value.data);
        }
      } catch {
        /* ignore metadata failure */
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const fetchProcedures = useCallback(async () => {
    const reqId = listReq.next();
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await procedureService.getProcedures({
        search: debouncedSearch.trim() || undefined,
        category: categoryFilter,
        status: statusFilter,
        page: pagination.page,
        limit: pagination.limit,
        sortBy,
        sortOrder,
      });
      if (!listReq.isLatest(reqId)) return;

      if (response?.success) {
        setProcedures(response.data || []);
        if (response.meta) {
          setPagination((prev) => ({
            ...prev,
            total: response.meta.total ?? 0,
            totalPages: response.meta.totalPages || 1,
          }));
        }
      } else {
        setProcedures([]);
        setLoadError(response?.message || 'Failed to load procedures');
      }
    } catch (error) {
      if (!listReq.isLatest(reqId)) return;
      const msg = errorText(error, 'Failed to load procedures');
      setProcedures([]);
      setPagination((prev) => ({ ...prev, total: 0, totalPages: 1 }));
      setLoadError(msg);
      showToast.error(msg);
    } finally {
      if (listReq.isLatest(reqId)) setIsLoading(false);
    }
  }, [debouncedSearch, categoryFilter, statusFilter, pagination.page, pagination.limit, sortBy, sortOrder, listReq]);

  useEffect(() => {
    fetchProcedures();
  }, [fetchProcedures]);

  const handleFormSubmit = async (formData) => {
    try {
      const response = selectedProcForEdit
        ? await procedureService.updateProcedure(selectedProcForEdit._id, formData)
        : await procedureService.createProcedure(formData);
      if (!response?.success) {
        showToast.error(response?.message || 'Failed to save procedure');
        return;
      }
      showToast.success(
        selectedProcForEdit
          ? 'Procedure updated'
          : `Procedure added${response.data?.procedureId ? ` (ID: ${response.data.procedureId})` : ''}`
      );
      setIsFormOpen(false);
      setSelectedProcForEdit(null);
      fetchProcedures();
    } catch (error) {
      showToast.error(errorText(error, 'Failed to save procedure'));
    }
  };

  const handleToggleStatus = async (proc) => {
    if (togglingId) return;
    const nextStatus = proc.status === 'Active' ? 'Inactive' : 'Active';
    setTogglingId(proc._id);
    try {
      const response = await procedureService.updateProcedure(proc._id, { status: nextStatus });
      if (response?.success) {
        showToast.success(`Procedure status set to ${nextStatus}`);
        fetchProcedures();
      } else {
        showToast.error(response?.message || 'Failed to update status');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to update status'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedProcForDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const response = await procedureService.deleteProcedure(selectedProcForDelete._id);
      if (response?.success) {
        showToast.success(response.message || 'Procedure removed from catalog');
        setSelectedProcForDelete(null);
        fetchProcedures();
      } else {
        showToast.error(response?.message || 'Failed to delete procedure');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to delete procedure'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSort = (field) => {
    resetToFirstPage();
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Procedures &amp; Treatments
            </h2>
            <Badge variant="info" dot>{role} Access</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage clinical treatments, aesthetic procedures, session durations, pricing, and GST rates
          </p>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Matching Procedures</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{pagination.total ?? procedures.length}</h3>
            </div>
            <div className="p-2.5 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-xl">
              <Sparkles className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Active (this page)</p>
              <h3 className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {procedures.filter((p) => p.status === 'Active').length}
              </h3>
            </div>
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-rose-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Inactive (this page)</p>
              <h3 className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">
                {procedures.filter((p) => p.status === 'Inactive').length}
              </h3>
            </div>
            <div className="p-2.5 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 rounded-xl">
              <XCircle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Categories Count</p>
              <h3 className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 mt-1">{categories.length}</h3>
            </div>
            <div className="p-2.5 bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 rounded-xl">
              <Layers className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <ProcedureFilters
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          resetToFirstPage();
        }}
        categoryFilter={categoryFilter}
        onCategoryChange={(v) => {
          setCategoryFilter(v);
          resetToFirstPage();
        }}
        statusFilter={statusFilter}
        onStatusChange={(v) => {
          setStatusFilter(v);
          resetToFirstPage();
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setCategoryFilter('all');
          setStatusFilter('all');
          resetToFirstPage();
        }}
        onAddProcedureClick={() => {
          setSelectedProcForEdit(null);
          setIsFormOpen(true);
        }}
        categories={categories}
      />

      {/* Procedures Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-t-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('procedureId')}>
                    <div className="flex items-center gap-1">
                      <span>Procedure ID</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('procedureName')}>
                    <div className="flex items-center gap-1">
                      <span>Procedure Name</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('price')}>
                    <div className="flex items-center gap-1">
                      <span>Price</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">GST %</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && procedures.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-slate-400">Loading procedures...</td>
                  </tr>
                )}
                {!isLoading && loadError && (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-rose-600 font-semibold">
                      {loadError}{' '}
                      <button type="button" className="underline cursor-pointer" onClick={fetchProcedures}>
                        Retry
                      </button>
                    </td>
                  </tr>
                )}
                {!isLoading && !loadError && procedures.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-slate-400">No procedures found.</td>
                  </tr>
                )}
                {procedures.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-primary-600 dark:text-primary-400">
                      {p.procedureId}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-slate-100">
                      {p.procedureName}
                      {p.description && <span className="text-[10px] text-slate-400 font-normal block truncate max-w-xs">{p.description}</span>}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">{p.category}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{p.department || '—'}</td>
                    <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">{p.durationMinutes ?? 30} min</td>
                    <td className="px-4 py-3 font-bold text-emerald-700 dark:text-emerald-400">₹{money(p.price)}</td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">{p.gst ?? 18}%</td>
                    <td className="px-4 py-3">
                      <Badge variant={p.status === 'Active' ? 'success' : 'danger'} dot>
                        {p.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <PermissionGuard permission="procedures.view">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                            onClick={() => setSelectedProcForView(p)}
                            title="View Procedure Details"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </PermissionGuard>

                        <PermissionGuard permission="procedures.edit">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-amber-600 hover:text-amber-800"
                            onClick={() => handleToggleStatus(p)}
                            title={p.status === 'Active' ? 'Deactivate Procedure' : 'Activate Procedure'}
                          >
                            {p.status === 'Active' ? <ToggleRight className="w-4 h-4 text-emerald-600" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
                          </Button>
                        </PermissionGuard>

                        <PermissionGuard permission="procedures.edit">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-primary-600 hover:text-primary-800"
                            onClick={() => {
                              setSelectedProcForEdit(p);
                              setIsFormOpen(true);
                            }}
                            title="Edit Procedure"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </PermissionGuard>

                        <PermissionGuard
                          permission="procedures.delete"
                          fallback={
                            <span className="p-1 text-slate-400 opacity-40 cursor-not-allowed" title="Requires procedures.delete permission">
                              <Lock className="w-4 h-4" />
                            </span>
                          }
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-rose-600 hover:text-rose-800"
                            onClick={() => setSelectedProcForDelete(p)}
                            title="Delete Procedure"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </PermissionGuard>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
          />
        </CardContent>
      </Card>

      {isFormOpen && (
        <ProcedureFormModal
          key={selectedProcForEdit?._id || 'new'}
          isOpen
          onClose={() => {
            setIsFormOpen(false);
            setSelectedProcForEdit(null);
          }}
          onSubmit={handleFormSubmit}
          initialData={selectedProcForEdit}
          categories={categories}
          departments={departments}
        />
      )}

      <ProcedureDetailsModal
        isOpen={!!selectedProcForView}
        onClose={() => setSelectedProcForView(null)}
        procedureData={selectedProcForView}
      />

      <ConfirmationDialog
        isOpen={!!selectedProcForDelete}
        onClose={() => setSelectedProcForDelete(null)}
        onConfirm={handleDeleteConfirm}
        title={`Delete Procedure - ${selectedProcForDelete?.procedureName}`}
        message={`Are you sure you want to remove ${selectedProcForDelete?.procedureId} from the procedures catalog? Procedures referenced on bills cannot be deleted.`}
        isDanger
        isLoading={isDeleting}
        confirmLabel="Remove Procedure"
      />
    </div>
  );
};

export default ProceduresPage;
