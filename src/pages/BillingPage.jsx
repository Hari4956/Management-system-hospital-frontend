import React, { useState, useEffect, useCallback } from 'react';
import {
  Receipt,
  CheckCircle2,
  Clock,
  XCircle,
  Pill,
  Eye,
  Trash2,
  Lock,
  ArrowUpDown,
  Printer,
  ArrowLeftRight,
  CreditCard,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import PermissionGuard from '@/components/common/PermissionGuard';
import useAuth from '@/hooks/useAuth';
import billingService from '@/features/billing/services/billingService';
import BillingFilters from '@/features/billing/components/BillingFilters';
import BillingFormModal from '@/features/billing/components/BillingFormModal';
import BillDetailsModal from '@/features/billing/components/BillDetailsModal';
import RecordBillPaymentModal from '@/features/billing/components/RecordBillPaymentModal';
import BillReturnModal from '@/features/billing/components/BillReturnModal';
import PrintInvoiceModal from '@/features/billing/components/PrintInvoiceModal';
import { showToast } from '@/utils/toastUtility';
import { formatDate } from '@/utils/dateFormatter';
import { getPatientName } from '@/features/patients/utils/patientHelpers';
import { useDebouncedValue, useLatestRequest, errorText, money } from '@/features/patients/utils/listHelpers';
import {
  billStatusVariant,
  paymentStatusVariant,
  canPayBill,
  canReturnBill,
  canCancelBill,
} from '@/features/billing/utils/billStatus';

export const BillingPage = () => {
  const { role } = useAuth();
  const [bills, setBills] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedBillForView, setSelectedBillForView] = useState(null);
  const [selectedBillForPayment, setSelectedBillForPayment] = useState(null);
  const [selectedBillForReturn, setSelectedBillForReturn] = useState(null);
  const [selectedBillForPrint, setSelectedBillForPrint] = useState(null);
  const [selectedBillForDelete, setSelectedBillForDelete] = useState(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [loadError, setLoadError] = useState('');

  const debouncedSearch = useDebouncedValue(searchQuery, 300);
  const listReq = useLatestRequest();

  const resetToFirstPage = () => setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));

  // Fetch Bills
  const fetchBills = useCallback(async () => {
    const reqId = listReq.next();
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await billingService.getBills({
        search: debouncedSearch.trim() || undefined,
        paymentStatus: paymentStatusFilter,
        status: statusFilter,
        page: pagination.page,
        limit: pagination.limit,
        sortBy,
        sortOrder,
      });
      if (!listReq.isLatest(reqId)) return;

      if (response?.success) {
        setBills(response.data || []);
        if (response.meta) {
          setPagination((prev) => ({
            ...prev,
            total: response.meta.total ?? 0,
            totalPages: response.meta.totalPages || 1,
          }));
        }
      } else {
        setBills([]);
        setLoadError(response?.message || 'Failed to load bills');
      }
    } catch (error) {
      if (!listReq.isLatest(reqId)) return;
      const msg = errorText(error, 'Failed to load bills');
      setBills([]);
      setPagination((prev) => ({ ...prev, total: 0, totalPages: 1 }));
      setLoadError(msg);
      showToast.error(msg);
    } finally {
      if (listReq.isLatest(reqId)) setIsLoading(false);
    }
  }, [debouncedSearch, paymentStatusFilter, statusFilter, pagination.page, pagination.limit, sortBy, sortOrder, listReq]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  // Form Submit Handler (modal stays open on failure so the user can correct it)
  const handleFormSubmit = async (formData) => {
    try {
      const response = await billingService.createBill(formData);
      if (response?.success) {
        const saved = response.data?.bill;
        showToast.success(
          `Bill ${saved?.billNumber || ''} created — total ₹${money(saved?.grandTotal)}, balance ₹${money(saved?.balanceAmount)}`,
          { duration: 6000 }
        );
        setIsFormOpen(false);
        fetchBills();
      } else {
        showToast.error(response?.message || 'Failed to complete billing');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to complete billing'));
    }
  };

  // Payment Recording Handler
  const handlePaymentSubmit = async (paymentData) => {
    try {
      const response = await billingService.recordPayment(paymentData.id, paymentData);
      if (response?.success) {
        showToast.success(response.message || 'Payment recorded');
        setSelectedBillForPayment(null);
        fetchBills();
      } else {
        showToast.error(response?.message || 'Failed to record payment');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to record payment'));
    }
  };

  // Return Medicine Handler
  const handleReturnSubmit = async (returnData) => {
    try {
      const response = await billingService.recordReturn(returnData.id, returnData);
      if (response?.success) {
        const due = Number(response.data?.refundDueToPatient) || 0;
        showToast.success(
          due > 0
            ? `Return processed. Hand ₹${money(due)} back to the patient (recorded as a refund).`
            : response.message || 'Medicine return processed and stock restored',
          due > 0 ? { duration: 9000 } : undefined
        );
        setSelectedBillForReturn(null);
        fetchBills();
      } else {
        showToast.error(response?.message || 'Failed to process return');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to process return'));
    }
  };

  // Delete / Cancel Bill Handler
  const handleDeleteConfirm = async () => {
    if (!selectedBillForDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const response = await billingService.deleteBill(selectedBillForDelete._id);
      if (response?.success) {
        const units = response.data?.restoredUnits;
        const refunded = Number(response.data?.refundedToPatient) || 0;
        showToast.success(
          refunded > 0
            ? `Bill cancelled. Hand ₹${money(refunded)} back to the patient (recorded as a refund)${units ? `; ${units} unit(s) restored to stock` : ''}.`
            : units !== undefined
              ? `Bill cancelled; ${units} unit(s) restored to inventory`
              : response.message || 'Bill cancelled',
          refunded > 0 ? { duration: 9000 } : undefined
        );
        setSelectedBillForDelete(null);
        fetchBills();
      } else {
        showToast.error(response?.message || 'Failed to cancel bill');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to cancel bill'));
    } finally {
      setIsDeleting(false);
    }
  };

  const activeBills = bills.filter((b) => b.status !== 'Cancelled');
  // Net of medicine returns, so the figure matches what patients actually owe.
  const pageBilled = activeBills.reduce((acc, b) => acc + (Number(b.netAmount ?? b.grandTotal) || 0), 0);
  const pageOutstanding = activeBills.reduce((acc, b) => acc + (Number(b.balanceAmount) || 0), 0);
  const pageMedicineBills = activeBills.filter((b) => b.status === 'Returned' || b.status === 'Partially Returned').length;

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
              Billing, Pharmacy & Payment Module
            </h2>
            <Badge variant="info" dot>{role} Portal</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Auto-load prescriptions, dispense medicines with FIFO stock selection, process payments, and print A5 / A4 invoices & thermal slips
          </p>
        </div>
      </div>

      {/* 6 KPI Dashboard Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Billed (this page)</p>
              <h3 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">₹{money(pageBilled)}</h3>
            </div>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <Receipt className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Matching Bills</p>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">{pagination.total ?? bills.length}</h3>
            </div>
            <div className="p-2 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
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

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Completed (this page)</p>
              <h3 className="text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-0.5">
                {bills.filter((b) => b.status === 'Completed').length}
              </h3>
            </div>
            <div className="p-2 bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-accent-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Returned (this page)</p>
              <h3 className="text-xl font-extrabold text-accent-600 dark:text-accent-400 mt-0.5">{pageMedicineBills}</h3>
            </div>
            <div className="p-2 bg-accent-50 dark:bg-accent-950 text-accent-600 dark:text-accent-400 rounded-lg">
              <Pill className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-rose-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Cancelled (this page)</p>
              <h3 className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">
                {bills.filter((b) => b.status === 'Cancelled').length}
              </h3>
            </div>
            <div className="p-2 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 rounded-lg">
              <XCircle className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Panel */}
      <BillingFilters
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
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
          setPaymentStatusFilter('all');
          setStatusFilter('all');
          resetToFirstPage();
        }}
        onCreateBillClick={() => setIsFormOpen(true)}
      />

      {/* Billing Invoice Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-t-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('billNumber')}>
                    <div className="flex items-center gap-1">
                      <span>Invoice No</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('createdAt')}>
                    <div className="flex items-center gap-1">
                      <span>Billing Date</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('grandTotal')}>
                    <div className="flex items-center gap-1">
                      <span>Amount</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Payment Status</th>
                  <th className="px-4 py-3">Bill Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && bills.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-slate-400">Loading bills...</td>
                  </tr>
                )}
                {!isLoading && loadError && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-rose-600 font-semibold">
                      {loadError}{' '}
                      <button type="button" className="underline cursor-pointer" onClick={fetchBills}>
                        Retry
                      </button>
                    </td>
                  </tr>
                )}
                {!isLoading && !loadError && bills.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-slate-400">No bills found.</td>
                  </tr>
                )}
                {bills.map((b) => {
                  const patName = getPatientName(b.patientId, '—');
                  const docName = b.doctorId?.name || '—';

                  return (
                    <tr key={b._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {b.billNumber}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-slate-100">
                        {patName}
                        {b.patientId && <span className="text-[10px] text-slate-400 font-mono block font-normal">{b.patientId.patientId}</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-medium">{docName}</td>
                      <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">
                        {formatDate(b.createdAt, 'short')}
                      </td>
                      <td className="px-4 py-3 font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                        ₹{money(b.grandTotal)}
                        {Number(b.refundAmount) > 0 && (
                          <span className="block text-[10px] font-semibold text-primary-600">Refund ₹{money(b.refundAmount)}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={paymentStatusVariant(b.paymentStatus)} dot>
                          {b.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={billStatusVariant(b.status)} dot>
                          {b.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {/* View Bill Details */}
                          <PermissionGuard permission="billing.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                              onClick={() => setSelectedBillForView(b)}
                              title="View Bill Details"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Print Invoice */}
                          <PermissionGuard permission="billing.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-primary-600 hover:text-primary-800"
                              onClick={() => setSelectedBillForPrint(b)}
                              title="Print Invoice (A5 / A4 / 80mm Thermal)"
                            >
                              <Printer className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Record Payment */}
                          {canPayBill(b) && (
                            <PermissionGuard permission="payments.create">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="p-1 text-emerald-600 hover:text-emerald-800"
                                onClick={() => setSelectedBillForPayment(b)}
                                title="Record Payment"
                              >
                                <CreditCard className="w-4 h-4" />
                              </Button>
                            </PermissionGuard>
                          )}

                          {/* Return Medicine */}
                          {canReturnBill(b) && (
                          <PermissionGuard permission="billing.edit">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-amber-600 hover:text-amber-800"
                              onClick={() => setSelectedBillForReturn(b)}
                              title="Medicine Return & Stock Restore"
                            >
                              <ArrowLeftRight className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>
                          )}

                          {/* Cancel Bill */}
                          {canCancelBill(b) && (
                          <PermissionGuard
                            permission="billing.delete"
                            fallback={
                              <span className="p-1 text-slate-400 opacity-40 cursor-not-allowed" title="Requires billing.delete permission">
                                <Lock className="w-4 h-4" />
                              </span>
                            }
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-rose-600 hover:text-rose-800"
                              onClick={() => setSelectedBillForDelete(b)}
                              title="Cancel Bill & Restore Stock"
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

      {/* Billing Form Modal */}
      {isFormOpen && (
        <BillingFormModal isOpen onClose={() => setIsFormOpen(false)} onSubmit={handleFormSubmit} />
      )}

      {/* Bill Details Modal */}
      <BillDetailsModal
        isOpen={!!selectedBillForView}
        onClose={() => setSelectedBillForView(null)}
        billData={selectedBillForView}
        onRecordPaymentClick={(bill) => {
          setSelectedBillForView(null);
          setSelectedBillForPayment(bill);
        }}
        onReturnClick={(bill) => {
          setSelectedBillForView(null);
          setSelectedBillForReturn(bill);
        }}
        onPrintClick={(bill) => {
          setSelectedBillForView(null);
          setSelectedBillForPrint(bill);
        }}
      />

      {/* Record Payment Modal */}
      {selectedBillForPayment && (
        <RecordBillPaymentModal
          key={selectedBillForPayment._id}
          isOpen
          onClose={() => setSelectedBillForPayment(null)}
          onSubmit={handlePaymentSubmit}
          billData={selectedBillForPayment}
        />
      )}

      {/* Bill Return Modal */}
      {selectedBillForReturn && (
        <BillReturnModal
          key={selectedBillForReturn._id}
          isOpen
          onClose={() => setSelectedBillForReturn(null)}
          onSubmit={handleReturnSubmit}
          billData={selectedBillForReturn}
        />
      )}

      {/* Print Invoice Modal */}
      <PrintInvoiceModal
        isOpen={!!selectedBillForPrint}
        onClose={() => setSelectedBillForPrint(null)}
        billData={selectedBillForPrint}
      />

      {/* Confirmation Dialog for Cancel Bill */}
      <ConfirmationDialog
        isOpen={!!selectedBillForDelete}
        onClose={() => setSelectedBillForDelete(null)}
        onConfirm={handleDeleteConfirm}
        title={`Cancel Bill - ${selectedBillForDelete?.billNumber}`}
        message={`Cancel invoice ${selectedBillForDelete?.billNumber}? Medicines go back into stock${Number(selectedBillForDelete?.paidAmount) > 0 ? ` and the ₹${money(selectedBillForDelete.paidAmount)} paid will be recorded as refunded to the patient` : ''}.`}
        isDanger
        isLoading={isDeleting}
        confirmLabel="Cancel Bill & Restore Stock"
      />
    </div>
  );
};

export default BillingPage;
