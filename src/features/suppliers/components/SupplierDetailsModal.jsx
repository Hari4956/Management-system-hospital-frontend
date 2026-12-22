import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Building2, Truck } from 'lucide-react';
import { errorText, money } from '@/features/patients/utils/listHelpers';
import { billStatusVariant, paymentStatusVariant } from '@/features/billing/utils/billStatus';
import supplierService from '../services/supplierService';
import { formatDate } from '@/utils/dateFormatter';

export const SupplierDetailsModal = ({ isOpen, onClose, supplierData }) => {
  const [activeTab, setActiveTab] = useState('basic');
  const [purchaseHistory, setPurchaseHistory] = useState(null);
  const [historyError, setHistoryError] = useState('');
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);

  const supplierId = supplierData?._id;

  useEffect(() => {
    setActiveTab('basic');
  }, [supplierId]);

  useEffect(() => {
    if (!supplierId || !isOpen) return undefined;
    let active = true;
    setPurchaseHistory(null);
    setHistoryError('');
    setIsHistoryLoading(true);
    (async () => {
      try {
        const response = await supplierService.getSupplierPurchases(supplierId);
        if (!active) return;
        setPurchaseHistory(response?.data || null);
      } catch (error) {
        if (active) setHistoryError(errorText(error, 'Could not load purchase history'));
      } finally {
        if (active) setIsHistoryLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [supplierId, isOpen]);

  if (!supplierData) return null;

  return (
    <Modal
      icon={Truck}
      isOpen={isOpen}
      onClose={onClose}
      title={`Supplier Profile - ${supplierData.supplierName}`}
      subtitle={`Supplier ID: ${supplierData.supplierId}`}
      maxWidth="max-w-2xl"
      footer={
        <Button size="sm" onClick={onClose}>
          Close Profile
        </Button>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary-600 text-white font-extrabold text-lg flex items-center justify-center shrink-0 shadow-md">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {supplierData.supplierName}
                </h3>
                <Badge variant={supplierData.status === 'Active' ? 'success' : 'danger'} dot>
                  {supplierData.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {supplierData.companyName ? `${supplierData.companyName} • ` : ''}Contact: <strong className="text-slate-800 dark:text-slate-200">{supplierData.contactPerson || '—'}</strong>
              </p>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-950 text-primary-700 dark:text-primary-300 font-extrabold text-right border border-primary-200 dark:border-primary-800">
            Terms: {supplierData.paymentTerms || '—'}
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto text-xs font-semibold pb-1">
          {[
            { id: 'basic', label: 'Basic Info' },
            { id: 'contact', label: 'Contact Details' },
            { id: 'tax', label: 'Tax & Licenses' },
            { id: 'bank', label: 'Bank Details' },
            { id: 'history', label: 'Purchase History' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Basic Info */}
        {activeTab === 'basic' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in pt-1">
            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">Company Name</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">{supplierData.companyName || 'Not specified'}</p>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">Credit Limit</span>
              <p className="font-bold text-emerald-600 dark:text-emerald-400">₹{money(supplierData.creditLimit)}</p>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 sm:col-span-2">
              <span className="text-slate-400">Remarks / Vendor Notes</span>
              <p className="text-slate-700 dark:text-slate-300">{supplierData.remarks || 'No notes logged for this supplier.'}</p>
            </div>
          </div>
        )}

        {/* Tab 2: Contact Details */}
        {activeTab === 'contact' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in pt-1">
            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">Primary Mobile Phone</span>
              <p className="font-mono font-bold text-slate-800 dark:text-slate-200">{supplierData.phone || '—'}</p>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">Email Address</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">{supplierData.email || 'None'}</p>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 sm:col-span-2">
              <span className="text-slate-400">Registered Office Address</span>
              <p className="text-slate-700 dark:text-slate-300">
                {[supplierData.address, supplierData.city, supplierData.state, supplierData.postalCode].filter(Boolean).join(', ') ||
                  'Address not registered'}
              </p>
            </div>
          </div>
        )}

        {/* Tab 3: Tax & Licenses */}
        {activeTab === 'tax' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 animate-fade-in pt-1">
            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">GSTIN Number</span>
              <p className="font-mono font-bold text-primary-600 dark:text-primary-400">{supplierData.gstNumber || 'Not provided'}</p>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">Drug License Number</span>
              <p className="font-mono font-bold text-purple-600 dark:text-purple-400">{supplierData.drugLicenseNumber || 'Not provided'}</p>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">PAN Number</span>
              <p className="font-mono font-bold text-slate-800 dark:text-slate-200">{supplierData.panNumber || 'Not provided'}</p>
            </div>
          </div>
        )}

        {/* Tab 4: Bank Details */}
        {activeTab === 'bank' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 animate-fade-in pt-1">
            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">Bank Name</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">{supplierData.bankName || 'Not specified'}</p>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">Account Number</span>
              <p className="font-mono font-bold text-slate-800 dark:text-slate-200">{supplierData.accountNumber || 'Not specified'}</p>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
              <span className="text-slate-400">IFSC Code</span>
              <p className="font-mono font-bold text-slate-800 dark:text-slate-200">{supplierData.ifscCode || 'Not specified'}</p>
            </div>
          </div>
        )}

        {/* Tab 5: Purchase History */}
        {activeTab === 'history' && (
          <div className="space-y-3 animate-fade-in pt-1">
            <span className="font-bold text-slate-900 dark:text-slate-100">Procurement History Summary</span>

            {purchaseHistory && (
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Invoices</span>
                  <span className="font-bold">{purchaseHistory.totalInvoices ?? 0}</span>
                </div>
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Total Purchased</span>
                  <span className="font-bold">₹{money(purchaseHistory.totalPurchasesAmount)}</span>
                </div>
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Outstanding</span>
                  <span className="font-bold text-amber-600">₹{money(purchaseHistory.totalOutstanding)}</span>
                </div>
              </div>
            )}

            {isHistoryLoading ? (
              <div className="p-6 text-center text-slate-400">Loading purchase history...</div>
            ) : historyError ? (
              <div className="p-6 text-center text-rose-600 font-semibold">{historyError}</div>
            ) : purchaseHistory?.purchases?.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                {purchaseHistory.purchases.map((inv, i) => (
                  <div key={inv._id || i} className="p-3 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{inv.invoiceNumber || inv.invoiceId}</span>
                      <p className="text-slate-400 text-[10px] mt-0.5">
                        {[inv.purchaseNumber, inv.date ? formatDate(inv.date, 'short') : null, `${inv.itemsCount ?? 0} item(s)`]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    </div>
                    <div className="text-right space-x-1">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 block">₹{money(inv.totalAmount)}</span>
                      <Badge variant={paymentStatusVariant(inv.paymentStatus)} dot>{inv.paymentStatus}</Badge>
                      {inv.status && inv.status !== 'Completed' && <Badge variant={billStatusVariant(inv.status)}>{inv.status}</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-slate-500 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                No purchases recorded with this supplier yet.
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default SupplierDetailsModal;
