import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { CreditCard, Wallet } from 'lucide-react';
import { showToast } from '@/utils/toastUtility';

export const RecordPaymentModal = ({
  isOpen,
  onClose,
  onSubmit,
  purchaseData = null,
  isLoading = false,
}) => {
  // Parent mounts this per purchase, so initial state comes from props.
  const currentBalance = Math.round((Number(purchaseData?.balanceAmount) || 0) * 100) / 100;
  const [paymentAmount, setPaymentAmount] = useState(() => (currentBalance > 0 ? currentBalance.toFixed(2) : ''));
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [remarks, setRemarks] = useState(() =>
    purchaseData ? `Payment installment towards invoice ${purchaseData.invoiceNumber}` : ''
  );
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!purchaseData) return null;

  const isCancelled = purchaseData.status === 'Cancelled';

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (isSubmitting) return;
    const value = Math.round(Number(paymentAmount) * 100) / 100;
    let msg = '';
    if (isCancelled) msg = 'Payments cannot be recorded against a cancelled purchase';
    else if (currentBalance <= 0) msg = 'This purchase has no outstanding balance';
    else if (!Number.isFinite(value) || value <= 0) msg = 'Payment amount must be greater than zero';
    else if (value > currentBalance) msg = `Payment cannot exceed the outstanding balance of ₹${currentBalance.toFixed(2)}`;
    if (msg) {
      setError(msg);
      showToast.error(msg);
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await onSubmit({
        id: purchaseData._id,
        paymentAmount: value,
        paymentMethod,
        remarks,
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
      title="Record Supplier Payment"
      subtitle={`Log payment installment for purchase invoice ${purchaseData.purchaseNumber}`}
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
            <span className="text-[10px] uppercase font-bold text-amber-900 dark:text-amber-300">Outstanding Balance</span>
            <h4 className="text-sm font-extrabold text-amber-700 dark:text-amber-400">₹{currentBalance.toFixed(2)}</h4>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block font-mono">Invoice: #{purchaseData.invoiceNumber}</span>
          </div>
        </div>

        <Input
          label="Payment Installment Amount (₹) *"
          type="number"
          step="0.01"
          min="0.01"
          max={currentBalance}
          error={error || undefined}
          value={paymentAmount}
          onChange={(e) => setPaymentAmount(e.target.value)}
        />

        <Select
          label="Payment Method *"
          options={[
            { value: 'Cash', label: 'Cash' },
            { value: 'UPI', label: 'UPI / Online' },
            { value: 'Card', label: 'Credit/Debit Card' },
            { value: 'Bank Transfer', label: 'Bank Transfer / NEFT' },
            { value: 'Credit', label: 'Credit Account Adjustment' },
          ]}
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
        />

        <Textarea
          label="Payment Reference / Remarks"
          placeholder="e.g. Paid via UPI Ref #901823901"
          rows={2}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </form>
    </Modal>
  );
};

export default RecordPaymentModal;
