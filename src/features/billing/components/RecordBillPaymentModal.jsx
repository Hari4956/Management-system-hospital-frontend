import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { CreditCard, Wallet } from 'lucide-react';
import { showToast } from '@/utils/toastUtility';

export const RecordBillPaymentModal = ({
  isOpen,
  onClose,
  onSubmit,
  billData = null,
  isLoading = false,
}) => {
  // Parent mounts this per bill, so initial state comes straight from props.
  const currentBalance = Math.round((Number(billData?.balanceAmount) || 0) * 100) / 100;
  const [amount, setAmount] = useState(() => (currentBalance > 0 ? currentBalance.toFixed(2) : ''));
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [transactionReference, setTransactionReference] = useState(() =>
    billData ? `Payment for Invoice #${billData.billNumber}` : ''
  );
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!billData) return null;

  const isCancelled = billData.status === 'Cancelled';
  const entered = Math.round(Number(amount) * 100) / 100;
  // Cash handed over beyond the balance is change to give back; only the balance is recorded.
  const change = paymentMethod === 'Cash' && Number.isFinite(entered) && entered > currentBalance
    ? Math.round((entered - currentBalance) * 100) / 100
    : 0;

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (isSubmitting) return;
    const value = change > 0 ? currentBalance : entered;
    let msg = '';
    if (isCancelled) msg = 'Payments cannot be recorded against a cancelled bill';
    else if (currentBalance <= 0) msg = 'This bill has no outstanding balance';
    else if (!Number.isFinite(value) || value <= 0) msg = 'Payment amount must be greater than zero';
    else if (value > currentBalance)
      msg = `₹${value.toFixed(2)} is more than the outstanding balance of ₹${currentBalance.toFixed(2)}. For ${paymentMethod}, enter at most the balance.`;
    if (msg) {
      setError(msg);
      showToast.error(msg);
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await onSubmit({
        id: billData._id,
        amount: value,
        paymentMethod,
        transactionReference,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      icon={Wallet}
      tone="success"
      isOpen={isOpen}
      onClose={onClose}
      title="Record Patient Bill Payment"
      subtitle={`Log payment installment for Invoice ${billData.billNumber}`}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isLoading || isSubmitting}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            isLoading={isLoading || isSubmitting}
            isDisabled={isCancelled || currentBalance <= 0}
            leftIcon={CreditCard}
          >
            Record Payment
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/40 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-amber-900 dark:text-amber-300">Pending Invoice Balance</span>
            <h4 className="text-sm font-extrabold text-amber-700 dark:text-amber-400">₹{currentBalance.toFixed(2)}</h4>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block font-mono">Invoice: {billData.billNumber}</span>
          </div>
        </div>

        <Input
          label="Received Payment Amount (₹) *"
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          error={error || undefined}
          helperText={change > 0 ? `Return change ₹${change.toFixed(2)} · ₹${currentBalance.toFixed(2)} is recorded` : undefined}
          onChange={(e) => setAmount(e.target.value)}
        />

        <Select
          label="Payment Method *"
          options={[
            { value: 'Cash', label: 'Cash' },
            { value: 'UPI', label: 'UPI / GPay / PhonePe' },
            { value: 'Credit Card', label: 'Credit Card' },
            { value: 'Debit Card', label: 'Debit Card' },
            { value: 'Net Banking', label: 'Net Banking' },
            { value: 'Credit', label: 'Credit Account Adjustment' },
          ]}
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
        />

        <Textarea
          label="Transaction Reference / Remarks"
          placeholder="e.g. Paid via UPI Txn ID #987123901"
          rows={2}
          value={transactionReference}
          onChange={(e) => setTransactionReference(e.target.value)}
        />
      </form>
    </Modal>
  );
};

export default RecordBillPaymentModal;
