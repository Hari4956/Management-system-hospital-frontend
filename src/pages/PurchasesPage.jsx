import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
  Eye,
  Trash2,
  Lock,
  ArrowUpDown,
  Printer,
  ArrowLeftRight,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import PermissionGuard from '@/components/common/PermissionGuard';
import useAuth from '@/hooks/useAuth';
import purchaseService from '@/features/purchases/services/purchaseService';
import supplierService from '@/features/suppliers/services/supplierService';
import PurchaseFilters from '@/features/purchases/components/PurchaseFilters';
import PurchaseFormModal from '@/features/purchases/components/PurchaseFormModal';
import PurchaseDetailsModal from '@/features/purchases/components/PurchaseDetailsModal';
import RecordPaymentModal from '@/features/purchases/components/RecordPaymentModal';
import PurchaseReturnModal from '@/features/purchases/components/PurchaseReturnModal';
import PrintPurchaseInvoiceModal from '@/features/purchases/components/PrintPurchaseInvoiceModal';
import { showToast } from '@/utils/toastUtility';
import { formatDate } from '@/utils/dateFormatter';
import { useDebouncedValue, useLatestRequest, errorText, money } from '@/features/patients/utils/listHelpers';
import {
  billStatusVariant,
  paymentStatusVariant,
  canPayBill,
  canReturnBill,
  isBillCancelled,
} from '@/features/billing/utils/billStatus';

export const PurchasesPage = () => {
  const { role } = useAuth();
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedPurForView, setSelectedPurForView] = useState(null);
  const [selectedPurForPayment, setSelectedPurForPayment] = useState(null);
  const [selectedPurForReturn, setSelectedPurForReturn] = useState(null);
  const [selectedPurForPrint, setSelectedPurForPrint] = useState(null);
  const [selectedPurForDelete, setSelectedPurForDelete] = useState(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [loadError, setLoadError] = useState('');

  const debouncedSearch = useDebouncedValue(searchQuery, 300);
  const listReq = useLatestRequest();

  const resetToFirstPage = () => setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));

  // Fetch Suppliers (for filter dropdown)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await supplierService.getSuppliers({ limit: 100 });
        if (active && response?.success) setSuppliers(response.data || []);
      } catch (err) {
        if (active) showToast.error(errorText(err, 'Could not load suppliers'));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Fetch Purchases
  const fetchPurchases = useCallback(async () => {
    const reqId = listReq.next();
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await purchaseService.getPurchases({
        search: debouncedSearch.trim() || undefined,
        supplierId: supplierFilter,
        paymentStatus: paymentStatusFilter,
        status: statusFilter,
        page: pagination.page,
        limit: pagination.limit,
        sortBy,
        sortOrder,
      });
      if (!listReq.isLatest(reqId)) return;

      if (response?.success) {
        setPurchases(response.data || []);
        if (response.meta) {
          setPagination((prev) => ({
            ...prev,
            total: response.meta.total ?? 0,
            totalPages: response.meta.totalPages || 1,
          }));
        }
      } else {
        setPurchases([]);
        setLoadError(response?.message || 'Failed to load purchases');
      }
    } catch (error) {
      if (!listReq.isLatest(reqId)) return;
      const msg = errorText(error, 'Failed to load purchases');
      setPurchases([]);
      setPagination((prev) => ({ ...prev, total: 0, totalPages: 1 }));
      setLoadError(msg);
      showToast.error(msg);
    } finally {
      if (listReq.isLatest(reqId)) setIsLoading(false);
    }
  }, [debouncedSearch, supplierFilter, paymentStatusFilter, statusFilter, pagination.page, pagination.limit, sortBy, sortOrder, listReq]);

  useEffect(() => {
    fetchPurchases();
  }, [fetchPurchases]);

  // Form Submit Handler (modal stays open on failure)
  const handleFormSubmit = async (formData) => {
    try {
      const response = await purchaseService.createPurchase(formData);
      if (response?.success) {
        const no = response.data?.purchase?.purchaseNumber;
        showToast.success(`Purchase recorded and posted to Inventory${no ? ` (${no})` : ''}`);
        setIsFormOpen(false);
        fetchPurchases();
      } else {
        showToast.error(response?.message || 'Failed to save purchase invoice');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to save purchase invoice'));
    }
  };

  // Payment Recording Handler
  const handlePaymentSubmit = async (paymentData) => {
    try {
      const response = await purchaseService.recordPayment(paymentData.id, paymentData);
      if (response?.success) {
        showToast.success(response.message || 'Payment recorded');
        setSelectedPurForPayment(null);
        fetchPurchases();
      } else {
        showToast.error(response?.message || 'Failed to record payment');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to record payment'));
    }
  };

  // Return Items Handler
  const handleReturnSubmit = async (returnData) => {
    try {
      const response = await purchaseService.recordReturn(returnData.id, returnData);
      if (response?.success) {
        showToast.success(response.message || 'Purchase items returned and inventory updated');
        setSelectedPurForReturn(null);
        fetchPurchases();
      } else {
        showToast.error(response?.message || 'Failed to process return');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to process return'));
    }
  };

  // Delete / Cancel Purchase Handler
  const handleDeleteConfirm = async () => {
    if (!selectedPurForDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const response = await purchaseService.deletePurchase(selectedPurForDelete._id);
      if (response?.success) {
        showToast.success(response.message || 'Purchase invoice removed');
        setSelectedPurForDelete(null);
        fetchPurchases();
      } else {
        showToast.error(response?.message || 'Failed to delete purchase');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to delete purchase'));
    } finally {
      setIsDeleting(false);
    }
  };

  const activePurchases = purchases.filter((p) => !isBillCancelled(p));
  const pageValue = activePurchases.reduce((acc, p) => acc + (Number(p.grandTotal) || 0), 0);
  const pagePaid = activePurchases.reduce((acc, p) => acc + (Number(p.paidAmount) || 0), 0);
  const pageOutstanding = activePurchases.reduce((acc, p) => acc + (Number(p.balanceAmount) || 0), 0);
  const pagePendingCount = activePurchases.filter((p) => Number(p.balanceAmount) > 0).length;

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
              Purchase Management Module
            </h2>
            <Badge variant="info" dot>{role} Portal</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Procure medicine stock from vendor suppliers, record payments, and auto-update inventory batches
          </p>
        </div>
      </div>

      {/* 5 KPI Dashboard Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Purchase Value (this page)</p>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">₹{money(pageValue)}</h3>
            </div>
            <div className="p-2 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-lg">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Paid (this page)</p>
              <h3 className="text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-0.5">₹{money(pagePaid)}</h3>
            </div>
            <div className="p-2 bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 rounded-lg">
              <Calendar className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Outstanding (this page)</p>
              <h3 className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">₹{money(pageOutstanding)}</h3>
            </div>
            <div className="p-2 bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Matching Invoices</p>
              <h3 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">{pagination.total ?? purchases.length}</h3>
            </div>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-accent-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">With Balance Due (this page)</p>
              <h3 className="text-xl font-extrabold text-accent-600 dark:text-accent-400 mt-0.5">{pagePendingCount}</h3>
            </div>
            <div className="p-2 bg-accent-50 dark:bg-accent-950 text-accent-600 dark:text-accent-400 rounded-lg">
              <CreditCard className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Panel */}
      <PurchaseFilters
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          resetToFirstPage();
        }}
        supplierFilter={supplierFilter}
        onSupplierChange={(v) => {
          setSupplierFilter(v);
          resetToFirstPage();
        }}
        paymentStatusFilter={paymentStatusFilter}
        onPaymentStatusChange={(v) => {
          setPaymentStatusFilter(v);
          resetToFirstPage();
        }}
        statusFilter={statusFilter}
        onStatusChange={(v) => {
          setStatusFilter(v);
          resetToFirstPage();
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setSupplierFilter('all');
          setPaymentStatusFilter('all');
          setStatusFilter('all');
          resetToFirstPage();
        }}
        onCreatePurchaseClick={() => setIsFormOpen(true)}
        suppliers={suppliers}
      />

      {/* Purchase Invoice Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-t-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('purchaseNumber')}>
                    <div className="flex items-center gap-1">
                      <span>Purchase No</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Supplier Name</th>
                  <th className="px-4 py-3">Invoice No</th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('purchaseDate')}>
                    <div className="flex items-center gap-1">
                      <span>Purchase Date</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('grandTotal')}>
                    <div className="flex items-center gap-1">
                      <span>Total Amount</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Payment Status</th>
                  <th className="px-4 py-3">Doc Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && purchases.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-slate-400">Loading purchases...</td>
                  </tr>
                )}
                {!isLoading && loadError && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-rose-600 font-semibold">
                      {loadError}{' '}
                      <button type="button" className="underline cursor-pointer" onClick={fetchPurchases}>
                        Retry
                      </button>
                    </td>
                  </tr>
                )}
                {!isLoading && !loadError && purchases.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-slate-400">No purchases found.</td>
                  </tr>
                )}
                {purchases.map((p) => {
                  const supName = p.supplierId?.supplierName || '—';

                  return (
                    <tr key={p._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-purple-600 dark:text-purple-400">
                        {p.purchaseNumber}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-slate-100">
                        {supName}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300 font-bold">
                        {p.invoiceNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">
                        {formatDate(p.purchaseDate, 'short')}
                      </td>
                      <td className="px-4 py-3 font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                        ₹{money(p.grandTotal)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={paymentStatusVariant(p.paymentStatus)} dot>
                          {p.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={billStatusVariant(p.status)} dot>
                          {p.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {/* View Purchase Details */}
                          <PermissionGuard permission="purchases.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                              onClick={() => setSelectedPurForView(p)}
                              title="View Invoice Details"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Print Invoice */}
                          <PermissionGuard permission="purchases.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-primary-600 hover:text-primary-800"
                              onClick={() => setSelectedPurForPrint(p)}
                              title="Print Purchase Receipt"
                            >
                              <Printer className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Record Payment */}
                          {canPayBill(p) && (
                            <PermissionGuard permission="purchases.edit">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="p-1 text-emerald-600 hover:text-emerald-800"
                                onClick={() => setSelectedPurForPayment(p)}
                                title="Record Payment"
                              >
                                <CreditCard className="w-4 h-4" />
                              </Button>
                            </PermissionGuard>
                          )}

                          {/* Return Items */}
                          {canReturnBill(p) && (
                          <PermissionGuard permission="purchases.edit">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-amber-600 hover:text-amber-800"
                              onClick={() => setSelectedPurForReturn(p)}
                              title="Return Items to Supplier"
                            >
                              <ArrowLeftRight className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>
                          )}

                          {/* Delete / Cancel Purchase */}
                          {!isBillCancelled(p) && (
                          <PermissionGuard
                            permission="purchases.delete"
                            fallback={
                              <span className="p-1 text-slate-400 opacity-40 cursor-not-allowed" title="Requires purchases.delete permission">
                                <Lock className="w-4 h-4" />
                              </span>
                            }
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-rose-600 hover:text-rose-800"
                              onClick={() => setSelectedPurForDelete(p)}
                              title="Cancel / Delete Purchase"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

      {/* Purchase Form Modal */}
      {isFormOpen && (
        <PurchaseFormModal isOpen onClose={() => setIsFormOpen(false)} onSubmit={handleFormSubmit} />
      )}

      {/* Purchase Details Modal */}
      <PurchaseDetailsModal
        isOpen={!!selectedPurForView}
        onClose={() => setSelectedPurForView(null)}
        purchaseData={selectedPurForView}
        onRecordPaymentClick={(pur) => {
          setSelectedPurForView(null);
          setSelectedPurForPayment(pur);
        }}
        onReturnClick={(pur) => {
          setSelectedPurForView(null);
          setSelectedPurForReturn(pur);
        }}
        onPrintClick={(pur) => {
          setSelectedPurForView(null);
          setSelectedPurForPrint(pur);
        }}
      />

      {/* Record Payment Modal */}
      {selectedPurForPayment && (
        <RecordPaymentModal
          key={selectedPurForPayment._id}
          isOpen
          onClose={() => setSelectedPurForPayment(null)}
          onSubmit={handlePaymentSubmit}
          purchaseData={selectedPurForPayment}
        />
      )}

      {/* Purchase Return Modal */}
      {selectedPurForReturn && (
        <PurchaseReturnModal
          key={selectedPurForReturn._id}
          isOpen
          onClose={() => setSelectedPurForReturn(null)}
          onSubmit={handleReturnSubmit}
          purchaseData={selectedPurForReturn}
        />
      )}

      {/* Print Purchase Invoice Modal */}
      <PrintPurchaseInvoiceModal
        isOpen={!!selectedPurForPrint}
        onClose={() => setSelectedPurForPrint(null)}
        purchaseData={selectedPurForPrint}
      />

      {/* Confirmation Dialog for Deletion */}
      <ConfirmationDialog
        isOpen={!!selectedPurForDelete}
        onClose={() => setSelectedPurForDelete(null)}
        onConfirm={handleDeleteConfirm}
        title={`Cancel Purchase - ${selectedPurForDelete?.purchaseNumber}`}
        message={`Are you sure you want to cancel purchase invoice ${selectedPurForDelete?.invoiceNumber}? Stock received on this invoice will be removed from inventory. This is refused if any of that stock has already been dispensed.`}
        isDanger
        isLoading={isDeleting}
        confirmLabel="Cancel Purchase"
      />
    </div>
  );
};

export default PurchasesPage;
