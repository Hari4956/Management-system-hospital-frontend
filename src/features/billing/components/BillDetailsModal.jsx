import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';
import { Receipt, Printer, CreditCard, ArrowLeftRight } from 'lucide-react';
import billingService from '../services/billingService';
import { formatDate } from '@/utils/dateFormatter';
import { showToast } from '@/utils/toastUtility';
import { getPatientName } from '@/features/patients/utils/patientHelpers';
import { errorText, money } from '@/features/patients/utils/listHelpers';
import { billStatusVariant, paymentStatusVariant, canPayBill, canReturnBill } from '../utils/billStatus';

export const BillDetailsModal = ({
  isOpen,
  onClose,
  billData,
  onRecordPaymentClick,
  onReturnClick,
  onPrintClick,
}) => {
  const [items, setItems] = useState([]);
  const [payments, setPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const billId = billData?._id;

  useEffect(() => {
    if (!billId || !isOpen) return undefined;
    let active = true;
    (async () => {
      setIsLoading(true);
      setLoadError('');
      setItems([]);
      setPayments([]);
      try {
        const response = await billingService.getBillById(billId);
        if (!active) return;
        setItems(response?.data?.items || []);
        setPayments(response?.data?.payments || []);
      } catch (error) {
        if (!active) return;
        const msg = errorText(error, 'Could not load bill details');
        setLoadError(msg);
        showToast.error(msg);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [billId, isOpen]);

  if (!billData) return null;

  const patientName = getPatientName(billData.patientId, '—');
  const doctorName = billData.doctorId?.name || '—';
  const refundAmount = Number(billData.refundAmount) || 0;

  return (
    <Modal
      icon={Receipt}
      isOpen={isOpen}
      onClose={onClose}
      title={`Patient Bill - ${billData.billNumber}`}
      subtitle={`Billing Date: ${formatDate(billData.createdAt, 'short')}`}
      maxWidth="max-w-3xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => onPrintClick(billData)} leftIcon={Printer}>
              Print Invoice
            </Button>
            {canPayBill(billData) && (
              <PermissionGuard permission="payments.create">
                <Button size="sm" variant="outline" onClick={() => onRecordPaymentClick(billData)} leftIcon={CreditCard}>
                  Record Payment
                </Button>
              </PermissionGuard>
            )}
            {canReturnBill(billData) && (
              <PermissionGuard permission="billing.edit">
                <Button size="sm" variant="outline" onClick={() => onReturnClick(billData)} leftIcon={ArrowLeftRight}>
                  Medicine Return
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
            <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center justify-center shrink-0 shadow-md">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{patientName}</h3>
                <Badge variant={billStatusVariant(billData.status)} dot>
                  {billData.status}
                </Badge>
                <Badge variant={paymentStatusVariant(billData.paymentStatus)}>{billData.paymentStatus}</Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Doctor: <strong className="text-slate-800 dark:text-slate-200">{doctorName}</strong> • Payment Method: {billData.paymentMethod || '—'}
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Grand Total Bill</span>
            <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
              ₹{money(billData.grandTotal)}
            </span>
          </div>
        </div>

        {/* Financial Breakdown Card */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Subtotal</span>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">₹{money(billData.subtotal)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Discount</span>
            <p className="text-sm font-bold text-rose-600 dark:text-rose-400">-₹{money(billData.discount)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">GST Tax</span>
            <p className="text-sm font-bold text-primary-600 dark:text-primary-400">+₹{money(billData.gst)}</p>
            {Number(billData.roundOff) ? (
              <p className="text-[10px] text-slate-500">
                Round off {billData.roundOff > 0 ? '+' : '-'}₹{money(Math.abs(billData.roundOff))}
              </p>
            ) : null}
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Paid Amount</span>
            <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">₹{money(billData.paidAmount)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Balance Payable</span>
            <p className="text-sm font-extrabold text-amber-600 dark:text-amber-400">₹{money(billData.balanceAmount)}</p>
          </div>
        </div>

        {refundAmount > 0 && (
          <div className="p-3 rounded-xl border border-primary-200 dark:border-primary-900 bg-primary-50 dark:bg-primary-950/40 flex justify-between font-bold text-primary-800 dark:text-primary-300">
            <span>Refund for returned medicines</span>
            <span className="font-mono">₹{money(refundAmount)}</span>
          </div>
        )}
        {billData.netAmount !== undefined && billData.netAmount !== null && Number(billData.netAmount) !== Number(billData.grandTotal) && (
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex justify-between font-bold">
            <span>Net Payable (after returns)</span>
            <span className="font-mono">₹{money(billData.netAmount)}</span>
          </div>
        )}

        {loadError && (
          <p className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold">{loadError}</p>
        )}

        {/* Line Items Table */}
        <div className="space-y-1.5">
          <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-wider">
            Bill Items & Dispensed Batches ({items.length})
          </h4>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2">Item Description</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">FIFO Batch #</th>
                  <th className="px-3 py-2 text-center">Qty</th>
                  <th className="px-3 py-2 text-center">Returned</th>
                  <th className="px-3 py-2">Unit Price</th>
                  <th className="px-3 py-2 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {isLoading && (
                  <tr>
                    <td colSpan={7} className="px-3 py-4 text-center text-slate-400">Loading items...</td>
                  </tr>
                )}
                {!isLoading && !loadError && items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-4 text-center text-slate-400">No items on this bill.</td>
                  </tr>
                )}
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2 font-bold text-slate-900 dark:text-slate-100">
                      {item.description || item.medicineId?.medicineName || 'Item'}
                    </td>
                    <td className="px-3 py-2">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold text-[10px]">
                        {item.itemType}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono font-bold text-primary-600">{item.batchNumber || 'N/A'}</td>
                    <td className="px-3 py-2 font-mono font-bold text-center">{item.quantity}</td>
                    <td className="px-3 py-2 font-mono text-center text-slate-500">{Number(item.returnedQuantity) || 0}</td>
                    <td className="px-3 py-2 font-mono text-emerald-600">₹{money(item.unitPrice)}</td>
                    <td className="px-3 py-2 font-mono font-extrabold text-right text-slate-900 dark:text-slate-100">
                      ₹{money(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment History Log */}
        {payments.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-wider">
              Payment Transactions ({payments.length})
            </h4>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2">
              {payments.map((p) => (
                <div key={p._id} className="p-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-slate-100">{p.paymentMethod}</span>
                    <span className="text-[10px] text-slate-400 font-mono ml-2">{formatDate(p.createdAt, 'short')}</span>
                    <p className="text-[11px] text-slate-500 mt-0.5">{p.transactionReference}</p>
                  </div>
                  <span className="font-mono font-extrabold text-emerald-600">₹{money(p.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default BillDetailsModal;
