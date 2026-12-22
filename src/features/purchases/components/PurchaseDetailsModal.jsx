import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ShoppingBag, Printer, CreditCard, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import PermissionGuard from '@/components/common/PermissionGuard';
import purchaseService from '../services/purchaseService';
import { formatDate } from '@/utils/dateFormatter';
import { showToast } from '@/utils/toastUtility';
import { errorText, money } from '@/features/patients/utils/listHelpers';
import { billStatusVariant, paymentStatusVariant, canPayBill, canReturnBill } from '@/features/billing/utils/billStatus';

export const PurchaseDetailsModal = ({
  isOpen,
  onClose,
  purchaseData,
  onRecordPaymentClick,
  onReturnClick,
  onPrintClick,
}) => {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const purchaseId = purchaseData?._id;

  useEffect(() => {
    if (!purchaseId || !isOpen) return undefined;
    let active = true;
    (async () => {
      setIsLoading(true);
      setLoadError('');
      setItems([]);
      try {
        const response = await purchaseService.getPurchaseById(purchaseId);
        if (!active) return;
        setItems(response?.data?.items || []);
      } catch (error) {
        if (!active) return;
        const msg = errorText(error, 'Could not load purchase details');
        setLoadError(msg);
        showToast.error(msg);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [purchaseId, isOpen]);

  if (!purchaseData) return null;

  const supplierName = purchaseData.supplierId?.supplierName || '—';
  const refundAmount = Number(purchaseData.returnAmount ?? purchaseData.refundAmount) || 0;

  return (
    <Modal
      icon={ShoppingBag}
      isOpen={isOpen}
      onClose={onClose}
      title={`Purchase Invoice - ${purchaseData.purchaseNumber}`}
      subtitle={`Supplier Invoice No: ${purchaseData.invoiceNumber}`}
      maxWidth="max-w-3xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => onPrintClick(purchaseData)} leftIcon={Printer}>
              Print Invoice
            </Button>
            {canPayBill(purchaseData) && (
              <PermissionGuard permission="purchases.edit">
                <Button size="sm" variant="outline" onClick={() => onRecordPaymentClick(purchaseData)} leftIcon={CreditCard}>
                  Record Payment
                </Button>
              </PermissionGuard>
            )}
            {canReturnBill(purchaseData) && (
              <PermissionGuard permission="purchases.edit">
                <Button size="sm" variant="outline" onClick={() => onReturnClick(purchaseData)} leftIcon={ArrowLeftRight}>
                  Return Items
                </Button>
              </PermissionGuard>
            )}
          </div>

          <Button size="sm" onClick={onClose}>
            Close Invoice
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Header Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-purple-600 text-white font-extrabold flex items-center justify-center shrink-0 shadow-md">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{supplierName}</h3>
                <Badge variant={billStatusVariant(purchaseData.status)} dot>
                  {purchaseData.status}
                </Badge>
                <Badge variant={paymentStatusVariant(purchaseData.paymentStatus)}>{purchaseData.paymentStatus}</Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Invoice Date: <strong className="text-slate-800 dark:text-slate-200">{formatDate(purchaseData.invoiceDate, 'short')}</strong> • Method: {purchaseData.paymentMethod}
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Invoice Grand Total</span>
            <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
              ₹{money(purchaseData.grandTotal)}
            </span>
          </div>
        </div>

        {/* Financial Breakdown Card */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Subtotal</span>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">₹{money(purchaseData.subtotal)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Discount</span>
            <p className="text-sm font-bold text-rose-600 dark:text-rose-400">-₹{money(purchaseData.discount)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">GST</span>
            <p className="text-sm font-bold text-primary-600 dark:text-primary-400">+₹{money(purchaseData.gst)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Paid Amount</span>
            <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">₹{money(purchaseData.paidAmount)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Balance Amount</span>
            <p className="text-sm font-extrabold text-amber-600 dark:text-amber-400">₹{money(purchaseData.balanceAmount)}</p>
          </div>
        </div>

        {refundAmount > 0 && (
          <div className="p-3 rounded-xl border border-primary-200 dark:border-primary-900 bg-primary-50 dark:bg-primary-950/40 flex justify-between font-bold text-primary-800 dark:text-primary-300">
            <span>Return credit from supplier</span>
            <span className="font-mono">₹{money(refundAmount)}</span>
          </div>
        )}
        {purchaseData.netAmount !== undefined && purchaseData.netAmount !== null && Number(purchaseData.netAmount) !== Number(purchaseData.grandTotal) && (
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex justify-between font-bold">
            <span>Net Payable (after returns)</span>
            <span className="font-mono">₹{money(purchaseData.netAmount)}</span>
          </div>
        )}

        {loadError && (
          <p className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold">{loadError}</p>
        )}

        {/* Line Items Table */}
        <div className="space-y-1.5">
          <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-wider">
            Procured Line Items ({items.length})
          </h4>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2">Medicine Name</th>
                  <th className="px-3 py-2">Batch #</th>
                  <th className="px-3 py-2">Expiry Date</th>
                  <th className="px-3 py-2 text-center">Qty</th>
                  <th className="px-3 py-2 text-center">Free Qty</th>
                  <th className="px-3 py-2 text-center">Returned</th>
                  <th className="px-3 py-2">Purchase Price</th>
                  <th className="px-3 py-2 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {isLoading && (
                  <tr>
                    <td colSpan={8} className="px-3 py-4 text-center text-slate-400">Loading items...</td>
                  </tr>
                )}
                {!isLoading && !loadError && items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-3 py-4 text-center text-slate-400">No items on this purchase.</td>
                  </tr>
                )}
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2 font-bold text-slate-900 dark:text-slate-100">
                      {item.medicineId?.medicineName || '—'}
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold text-primary-600">{item.batchNumber}</td>
                    <td className="px-3 py-2 font-mono">{formatDate(item.expiryDate, 'short')}</td>
                    <td className="px-3 py-2 font-mono font-bold text-center">{item.quantity}</td>
                    <td className="px-3 py-2 font-mono text-center text-slate-500">{item.freeQuantity || 0}</td>
                    <td className="px-3 py-2 font-mono text-center text-slate-500">{Number(item.returnedQuantity) || 0}</td>
                    <td className="px-3 py-2 font-mono text-emerald-600">₹{money(item.purchasePrice)}</td>
                    <td className="px-3 py-2 font-mono font-extrabold text-right text-slate-900 dark:text-slate-100">
                      ₹{money(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Remarks / Inventory Sync */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Batches automatically posted to Inventory with StockMovement audit trails.</span>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default PurchaseDetailsModal;
