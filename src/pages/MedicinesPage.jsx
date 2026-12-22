import React, { useState, useEffect, useCallback } from 'react';
import {
  Pill,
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
import medicineService from '@/features/medicines/services/medicineService';
import MedicineFilters from '@/features/medicines/components/MedicineFilters';
import MedicineFormModal from '@/features/medicines/components/MedicineFormModal';
import MedicineDetailsModal from '@/features/medicines/components/MedicineDetailsModal';
import CategoryManagerModal from '@/features/medicines/components/CategoryManagerModal';
import MedicineBulkUploadModal from '@/features/medicines/components/MedicineBulkUploadModal';
import { showToast } from '@/utils/toastUtility';
import { useDebouncedValue, useLatestRequest, errorText, money } from '@/features/patients/utils/listHelpers';

export const MedicinesPage = () => {
  const { role } = useAuth();
  const [medicines, setMedicines] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([
    'Antibiotics',
    'Pain Killers',
    'Vitamin Supplements',
    'Antiseptics',
    'Diabetes',
    'Blood Pressure',
    'Cardiology',
    'Pediatrics',
    'Skin Care',
    'Eye Care',
    'ENT',
    'General Medicine',
    'Emergency',
    'Others',
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [supplierFilter, setSupplierFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [selectedMedForEdit, setSelectedMedForEdit] = useState(null);
  const [selectedMedForView, setSelectedMedForView] = useState(null);
  const [selectedMedForDelete, setSelectedMedForDelete] = useState(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [loadError, setLoadError] = useState('');

  const debouncedSearch = useDebouncedValue(searchQuery, 300);
  const listReq = useLatestRequest();

  const resetToFirstPage = () => setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));

  // Fetch Categories & Active Suppliers
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [catRes, supRes] = await Promise.all([
          medicineService.getCategories(),
          medicineService.getSuppliers(),
        ]);
        if (active && catRes?.success && Array.isArray(catRes.data)) {
          const names = catRes.data.map((c) => c.name).filter(Boolean);
          setCategories((prev) => Array.from(new Set([...prev, ...names])));
        }
        if (active && supRes?.success && Array.isArray(supRes.data)) {
          setSuppliers(supRes.data);
        }
      } catch (err) {
        if (active) showToast.error(errorText(err, 'Could not load medicine metadata'));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Fetch Medicines Catalog
  const fetchMedicines = useCallback(async () => {
    const reqId = listReq.next();
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await medicineService.getMedicines({
        search: debouncedSearch.trim() || undefined,
        category: categoryFilter,
        supplierId: supplierFilter,
        medicineType: typeFilter,
        status: statusFilter,
        page: pagination.page,
        limit: pagination.limit,
        sortBy,
        sortOrder,
      });
      if (!listReq.isLatest(reqId)) return;

      if (response?.success) {
        setMedicines(response.data || []);
        if (response.meta) {
          setPagination((prev) => ({
            ...prev,
            total: response.meta.total ?? 0,
            totalPages: response.meta.totalPages || 1,
          }));
        }
      } else {
        setMedicines([]);
        setLoadError(response?.message || 'Failed to load medicines');
      }
    } catch (error) {
      if (!listReq.isLatest(reqId)) return;
      const msg = errorText(error, 'Failed to load medicines');
      setMedicines([]);
      setPagination((prev) => ({ ...prev, total: 0, totalPages: 1 }));
      setLoadError(msg);
      showToast.error(msg);
    } finally {
      if (listReq.isLatest(reqId)) setIsLoading(false);
    }
  }, [debouncedSearch, categoryFilter, supplierFilter, typeFilter, statusFilter, pagination.page, pagination.limit, sortBy, sortOrder, listReq]);

  useEffect(() => {
    fetchMedicines();
  }, [fetchMedicines]);

  // Form Submit Handler — form stays open on failure
  const handleFormSubmit = async (formData) => {
    try {
      const response = selectedMedForEdit
        ? await medicineService.updateMedicine(selectedMedForEdit._id, formData)
        : await medicineService.createMedicine(formData);
      if (!response?.success) {
        showToast.error(response?.message || 'Failed to save medicine catalog record');
        return;
      }
      showToast.success(
        selectedMedForEdit
          ? 'Medicine catalog updated'
          : `Medicine cataloged${response.data?.medicineId ? ` (ID: ${response.data.medicineId})` : ''}`
      );
      setIsFormOpen(false);
      setSelectedMedForEdit(null);
      fetchMedicines();
    } catch (error) {
      showToast.error(errorText(error, 'Failed to save medicine catalog record'));
    }
  };

  // Toggle Status Handler
  const handleToggleStatus = async (med) => {
    if (togglingId) return;
    const nextStatus = med.status === 'Active' ? 'Inactive' : 'Active';
    setTogglingId(med._id);
    try {
      const response = await medicineService.updateMedicine(med._id, { status: nextStatus });
      if (response?.success) {
        showToast.success(`Medicine status set to ${nextStatus}`);
        fetchMedicines();
      } else {
        showToast.error(response?.message || 'Failed to update status');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to update status'));
    } finally {
      setTogglingId(null);
    }
  };

  // Delete Handler
  const handleDeleteConfirm = async () => {
    if (!selectedMedForDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const response = await medicineService.deleteMedicine(selectedMedForDelete._id);
      if (response?.success) {
        showToast.success(response.message || 'Medicine removed from catalog');
        setSelectedMedForDelete(null);
        fetchMedicines();
      } else {
        showToast.error(response?.message || 'Failed to delete medicine');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to delete medicine'));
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
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Medicine Master Module
            </h2>
            <Badge variant="info" dot>{role} Access</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Central hospital medicine catalog for formulas, pricing, categories, and GST master entries
          </p>
        </div>
      </div>

      {/* 4 KPI Dashboard Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Matching Medicines</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{pagination.total ?? medicines.length}</h3>
            </div>
            <div className="p-2.5 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-xl">
              <Pill className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Active (this page)</p>
              <h3 className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {medicines.filter((m) => m.status === 'Active').length}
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
                {medicines.filter((m) => m.status === 'Inactive').length}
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

      {/* Filter Panel */}
      <MedicineFilters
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
        supplierFilter={supplierFilter}
        onSupplierChange={(v) => {
          setSupplierFilter(v);
          resetToFirstPage();
        }}
        typeFilter={typeFilter}
        onTypeChange={(v) => {
          setTypeFilter(v);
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
          setSupplierFilter('all');
          setTypeFilter('all');
          setStatusFilter('all');
          resetToFirstPage();
        }}
        onAddMedicineClick={() => {
          setSelectedMedForEdit(null);
          setIsFormOpen(true);
        }}
        onBulkUploadClick={() => setIsBulkOpen(true)}
        onManageCategoriesClick={() => setIsCategoryOpen(true)}
        categories={categories}
        suppliers={suppliers}
      />

      {/* Medicine Catalog Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-t-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('medicineId')}>
                    <div className="flex items-center gap-1">
                      <span>Medicine ID</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('medicineName')}>
                    <div className="flex items-center gap-1">
                      <span>Medicine Name</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Generic Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('supplierName')}>
                    <div className="flex items-center gap-1">
                      <span>Supplier Name</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Manufacturer</th>
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3">Selling Price</th>
                  <th className="px-4 py-3">Minimum Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && medicines.length === 0 && (
                  <tr>
                    <td colSpan={12} className="px-4 py-6 text-center text-slate-400">Loading medicines...</td>
                  </tr>
                )}
                {!isLoading && loadError && (
                  <tr>
                    <td colSpan={12} className="px-4 py-6 text-center text-rose-600 font-semibold">
                      {loadError}{' '}
                      <button type="button" className="underline cursor-pointer" onClick={fetchMedicines}>
                        Retry
                      </button>
                    </td>
                  </tr>
                )}
                {!isLoading && !loadError && medicines.length === 0 && (
                  <tr>
                    <td colSpan={12} className="px-4 py-6 text-center text-slate-400">No medicines found.</td>
                  </tr>
                )}
                {medicines.map((m) => (
                  <tr key={m._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {m.medicineId}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-slate-100">
                      {m.medicineName}
                      <span className="text-[10px] text-slate-400 font-normal block">{m.medicineType} ({m.strength || '500mg'})</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400 font-medium">{m.genericName || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                        {m.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-medium">
                      {m.supplierId?.supplierName || m.supplierName || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{m.manufacturer || '—'}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-mono">{m.unit}</td>
                    <td className="px-4 py-3 font-bold text-emerald-700 dark:text-emerald-400">
                      ₹{money(m.sellingPrice)}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">{m.minimumStock ?? '—'} Units</td>
                    <td className="px-4 py-3">
                      <Badge variant={m.status === 'Active' ? 'success' : 'danger'} dot>
                        {m.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        {/* View Medicine Details */}
                        <PermissionGuard permission="medicines.view">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                            onClick={() => setSelectedMedForView(m)}
                            title="View Catalog Details"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </PermissionGuard>

                        {/* Toggle Status */}
                        <PermissionGuard permission="medicines.edit">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-amber-600 hover:text-amber-800"
                            onClick={() => handleToggleStatus(m)}
                            title={m.status === 'Active' ? 'Deactivate Catalog Item' : 'Activate Catalog Item'}
                          >
                            {m.status === 'Active' ? <ToggleRight className="w-4 h-4 text-emerald-600" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
                          </Button>
                        </PermissionGuard>

                        {/* Edit Medicine */}
                        <PermissionGuard permission="medicines.edit">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-primary-600 hover:text-primary-800"
                            onClick={() => {
                              setSelectedMedForEdit(m);
                              setIsFormOpen(true);
                            }}
                            title="Edit Medicine Record"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </PermissionGuard>

                        {/* Delete Medicine */}
                        <PermissionGuard
                          permission="medicines.delete"
                          fallback={
                            <span className="p-1 text-slate-400 opacity-40 cursor-not-allowed" title="Requires medicines.delete permission">
                              <Lock className="w-4 h-4" />
                            </span>
                          }
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-rose-600 hover:text-rose-800"
                            onClick={() => setSelectedMedForDelete(m)}
                            title="Delete Medicine Record"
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

      {/* Medicine Form Modal (Create / Edit) */}
      {isFormOpen && (
        <MedicineFormModal
          key={selectedMedForEdit?._id || 'new'}
          isOpen
          onClose={() => {
            setIsFormOpen(false);
            setSelectedMedForEdit(null);
          }}
          onSubmit={handleFormSubmit}
          initialData={selectedMedForEdit}
          categories={categories}
          suppliers={suppliers}
        />
      )}

      {/* Bulk upload (CSV / Excel); mounted only while open so each opening starts clean */}
      {isBulkOpen && (
        <MedicineBulkUploadModal
          isOpen
          onClose={() => setIsBulkOpen(false)}
          categories={categories}
          onImported={({ newCategories }) => {
            if (newCategories?.length) setCategories((prev) => Array.from(new Set([...prev, ...newCategories])));
            fetchMedicines();
          }}
        />
      )}

      {/* Medicine Details Modal */}
      <MedicineDetailsModal
        isOpen={!!selectedMedForView}
        onClose={() => setSelectedMedForView(null)}
        medicineData={selectedMedForView}
      />

      {/* Category Manager Modal */}
      <CategoryManagerModal
        isOpen={isCategoryOpen}
        onClose={() => setIsCategoryOpen(false)}
        categories={categories}
        onCategoryAdded={(newCat) => setCategories((prev) => Array.from(new Set([...prev, newCat])))}
      />

      {/* Confirmation Dialog for Deletion */}
      <ConfirmationDialog
        isOpen={!!selectedMedForDelete}
        onClose={() => setSelectedMedForDelete(null)}
        onConfirm={handleDeleteConfirm}
        title={`Delete Medicine - ${selectedMedForDelete?.medicineName}`}
        message={`Are you sure you want to remove ${selectedMedForDelete?.medicineId} from the central hospital catalog? Medicines with stock, purchases or bills cannot be deleted.`}
        isDanger
        isLoading={isDeleting}
        confirmLabel="Remove Medicine"
      />
    </div>
  );
};

export default MedicinesPage;
