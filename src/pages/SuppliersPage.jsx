import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  CheckCircle2,
  XCircle,
  ShoppingBag,
  CreditCard,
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
import supplierService from '@/features/suppliers/services/supplierService';
import SupplierFilters from '@/features/suppliers/components/SupplierFilters';
import SupplierFormModal from '@/features/suppliers/components/SupplierFormModal';
import SupplierDetailsModal from '@/features/suppliers/components/SupplierDetailsModal';
import { showToast } from '@/utils/toastUtility';
import { useDebouncedValue, useLatestRequest, errorText, money } from '@/features/patients/utils/listHelpers';

export const SuppliersPage = () => {
  const { role } = useAuth();
  const [suppliers, setSuppliers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentTermsFilter, setPaymentTermsFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedSupForEdit, setSelectedSupForEdit] = useState(null);
  const [selectedSupForView, setSelectedSupForView] = useState(null);
  const [selectedSupForDelete, setSelectedSupForDelete] = useState(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [loadError, setLoadError] = useState('');

  const debouncedSearch = useDebouncedValue(searchQuery, 300);
  const listReq = useLatestRequest();

  const resetToFirstPage = () => setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));

  // Fetch Suppliers
  const fetchSuppliers = useCallback(async () => {
    const reqId = listReq.next();
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await supplierService.getSuppliers({
        search: debouncedSearch.trim() || undefined,
        paymentTerms: paymentTermsFilter,
        status: statusFilter,
        page: pagination.page,
        limit: pagination.limit,
        sortBy,
        sortOrder,
      });
      if (!listReq.isLatest(reqId)) return;

      if (response?.success) {
        setSuppliers(response.data || []);
        if (response.meta) {
          setPagination((prev) => ({
            ...prev,
            total: response.meta.total ?? 0,
            totalPages: response.meta.totalPages || 1,
          }));
        }
      } else {
        setSuppliers([]);
        setLoadError(response?.message || 'Failed to load suppliers');
      }
    } catch (error) {
      if (!listReq.isLatest(reqId)) return;
      const msg = errorText(error, 'Failed to load suppliers');
      setSuppliers([]);
      setPagination((prev) => ({ ...prev, total: 0, totalPages: 1 }));
      setLoadError(msg);
      showToast.error(msg);
    } finally {
      if (listReq.isLatest(reqId)) setIsLoading(false);
    }
  }, [debouncedSearch, paymentTermsFilter, statusFilter, pagination.page, pagination.limit, sortBy, sortOrder, listReq]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  // Form Submit Handler — form stays open on failure
  const handleFormSubmit = async (formData) => {
    try {
      const response = selectedSupForEdit
        ? await supplierService.updateSupplier(selectedSupForEdit._id, formData)
        : await supplierService.createSupplier(formData);
      if (!response?.success) {
        showToast.error(response?.message || 'Failed to save supplier record');
        return;
      }
      showToast.success(
        selectedSupForEdit
          ? 'Supplier profile updated'
          : `Supplier registered${response.data?.supplierId ? ` (ID: ${response.data.supplierId})` : ''}`
      );
      setIsFormOpen(false);
      setSelectedSupForEdit(null);
      fetchSuppliers();
    } catch (error) {
      showToast.error(errorText(error, 'Failed to save supplier record'));
    }
  };

  // Toggle Status Handler
  const handleToggleStatus = async (sup) => {
    if (togglingId) return;
    const nextStatus = sup.status === 'Active' ? 'Inactive' : 'Active';
    setTogglingId(sup._id);
    try {
      const response = await supplierService.updateSupplier(sup._id, { status: nextStatus });
      if (response?.success) {
        showToast.success(`Supplier status updated to ${nextStatus}`);
        fetchSuppliers();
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
    if (!selectedSupForDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const response = await supplierService.deleteSupplier(selectedSupForDelete._id);
      if (response?.success) {
        showToast.success(response.message || 'Supplier record deleted');
        setSelectedSupForDelete(null);
        fetchSuppliers();
      } else {
        showToast.error(response?.message || 'Failed to delete supplier');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to delete supplier'));
    } finally {
      setIsDeleting(false);
    }
  };

  const pageCreditLimit = suppliers.reduce((acc, s) => acc + (Number(s.creditLimit) || 0), 0);
  const pageGstRegistered = suppliers.filter((s) => s.gstNumber).length;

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
              Supplier Management Module
            </h2>
            <Badge variant="info" dot>{role} Portal</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Register vendor suppliers, manage credit terms, drug licenses, GST records, and banking info
          </p>
        </div>
      </div>

      {/* 5 KPI Dashboard Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Matching Suppliers</p>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">{pagination.total ?? suppliers.length}</h3>
            </div>
            <div className="p-2 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-lg">
              <Building2 className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Active Vendors</p>
              <h3 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {suppliers.filter((s) => s.status === 'Active').length}
              </h3>
            </div>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-rose-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Inactive Vendors</p>
              <h3 className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">
                {suppliers.filter((s) => s.status === 'Inactive').length}
              </h3>
            </div>
            <div className="p-2 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 rounded-lg">
              <XCircle className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">GST Registered (this page)</p>
              <h3 className="text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-0.5">{pageGstRegistered}</h3>
            </div>
            <div className="p-2 bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 rounded-lg">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Credit Limits (this page)</p>
              <h3 className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">₹{money(pageCreditLimit)}</h3>
            </div>
            <div className="p-2 bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 rounded-lg">
              <CreditCard className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Panel */}
      <SupplierFilters
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          resetToFirstPage();
        }}
        paymentTermsFilter={paymentTermsFilter}
        onPaymentTermsChange={(v) => {
          setPaymentTermsFilter(v);
          resetToFirstPage();
        }}
        statusFilter={statusFilter}
        onStatusChange={(v) => {
          setStatusFilter(v);
          resetToFirstPage();
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setPaymentTermsFilter('all');
          setStatusFilter('all');
          resetToFirstPage();
        }}
        onAddSupplierClick={() => {
          setSelectedSupForEdit(null);
          setIsFormOpen(true);
        }}
      />

      {/* Supplier Table Card */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-t-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('supplierId')}>
                    <div className="flex items-center gap-1">
                      <span>Supplier ID</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('supplierName')}>
                    <div className="flex items-center gap-1">
                      <span>Supplier Name</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Contact Person</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">GSTIN</th>
                  <th className="px-4 py-3">Payment Terms</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && suppliers.length === 0 && (
                  <tr>
                    <td colSpan={12} className="px-4 py-6 text-center text-slate-400">Loading suppliers...</td>
                  </tr>
                )}
                {!isLoading && loadError && (
                  <tr>
                    <td colSpan={12} className="px-4 py-6 text-center text-rose-600 font-semibold">
                      {loadError}{' '}
                      <button type="button" className="underline cursor-pointer" onClick={fetchSuppliers}>
                        Retry
                      </button>
                    </td>
                  </tr>
                )}
                {!isLoading && !loadError && suppliers.length === 0 && (
                  <tr>
                    <td colSpan={12} className="px-4 py-6 text-center text-slate-400">No suppliers found.</td>
                  </tr>
                )}
                {suppliers.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-primary-600 dark:text-primary-400">
                      {s.supplierId}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-slate-100">
                      {s.supplierName}
                      {s.city && <span className="text-[10px] text-slate-400 font-normal block">{s.city}, {s.state}</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-medium">{s.companyName || '—'}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{s.contactPerson || '—'}</td>
                    <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">{s.phone}</td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">{s.gstNumber || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{s.paymentTerms || '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant={s.status === 'Active' ? 'success' : 'danger'} dot>
                        {s.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        {/* View Supplier Details */}
                        <PermissionGuard permission="suppliers.view">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                            onClick={() => setSelectedSupForView(s)}
                            title="View Supplier Profile"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </PermissionGuard>

                        {/* Toggle Status */}
                        <PermissionGuard permission="suppliers.edit">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-amber-600 hover:text-amber-800"
                            onClick={() => handleToggleStatus(s)}
                            title={s.status === 'Active' ? 'Deactivate Supplier' : 'Activate Supplier'}
                          >
                            {s.status === 'Active' ? <ToggleRight className="w-4 h-4 text-emerald-600" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
                          </Button>
                        </PermissionGuard>

                        {/* Edit Supplier */}
                        <PermissionGuard permission="suppliers.edit">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-primary-600 hover:text-primary-800"
                            onClick={() => {
                              setSelectedSupForEdit(s);
                              setIsFormOpen(true);
                            }}
                            title="Edit Supplier"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </PermissionGuard>

                        {/* Delete Supplier */}
                        <PermissionGuard
                          permission="suppliers.delete"
                          fallback={
                            <span className="p-1 text-slate-400 opacity-40 cursor-not-allowed" title="Requires suppliers.delete permission">
                              <Lock className="w-4 h-4" />
                            </span>
                          }
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 text-rose-600 hover:text-rose-800"
                            onClick={() => setSelectedSupForDelete(s)}
                            title="Delete Supplier Record"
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

      {/* Supplier Form Modal */}
      {isFormOpen && (
        <SupplierFormModal
          key={selectedSupForEdit?._id || 'new'}
          isOpen
          onClose={() => {
            setIsFormOpen(false);
            setSelectedSupForEdit(null);
          }}
          onSubmit={handleFormSubmit}
          initialData={selectedSupForEdit}
        />
      )}

      {/* Supplier Profile Modal */}
      <SupplierDetailsModal
        isOpen={!!selectedSupForView}
        onClose={() => setSelectedSupForView(null)}
        supplierData={selectedSupForView}
      />

      {/* Confirmation Dialog for Deletion */}
      <ConfirmationDialog
        isOpen={!!selectedSupForDelete}
        onClose={() => setSelectedSupForDelete(null)}
        onConfirm={handleDeleteConfirm}
        title={`Delete Supplier - ${selectedSupForDelete?.supplierName}`}
        message={`Are you sure you want to delete supplier ${selectedSupForDelete?.supplierId}? Suppliers with purchase records cannot be deleted.`}
        isDanger
        isLoading={isDeleting}
        confirmLabel="Delete Supplier"
      />
    </div>
  );
};

export default SuppliersPage;
