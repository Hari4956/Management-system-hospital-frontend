import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Wrench, SlidersHorizontal } from 'lucide-react';
import { showToast } from '@/utils/toastUtility';

// Server: 'Damaged' / 'Expired' record dedicated movement types and may only reduce stock;
// any other reason is logged as a 'Manual Adjustment'. 'Lost' is also reduce-only by nature.
const REDUCE_ONLY = ['Damaged', 'Expired', 'Lost'];

export const StockAdjustmentModal = ({
  isOpen,
  onClose,
  onSubmit,
  inventoryBatch = null,
  isLoading = false,
}) => {
  // Parent mounts this per batch, so initial state comes from props.
  const currentQty = Number(inventoryBatch?.availableQuantity) || 0;
  const [adjustmentType, setAdjustmentType] = useState('Damaged');
  const [newAvailableQuantity, setNewAvailableQuantity] = useState(String(currentQty));
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!inventoryBatch) return null;

  const parsedQty = /^\d+$/.test(newAvailableQuantity) ? parseInt(newAvailableQuantity, 10) : NaN;
  const qtyDiff = Number.isFinite(parsedQty) ? parsedQty - currentQty : 0;
  const reduceOnly = REDUCE_ONLY.includes(adjustmentType);

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (isSubmitting) return;
    let msg = '';
    if (!Number.isFinite(parsedQty) || parsedQty < 0) msg = 'New quantity must be a whole number of 0 or more';
    else if (parsedQty === currentQty) msg = 'New quantity is the same as the current balance';
    else if (reduceOnly && parsedQty > currentQty) msg = `A "${adjustmentType}" adjustment can only reduce stock`;
    else if (!remarks.trim()) msg = 'Please enter a reason for this adjustment';
    if (msg) {
      setError(msg);
      showToast.error(msg);
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await onSubmit({
        inventoryId: inventoryBatch._id,
        adjustmentType,
        newAvailableQuantity: parsedQty,
        remarks: remarks.trim(),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const medicineName = inventoryBatch.medicineId
    ? `${inventoryBatch.medicineId.medicineName} (Batch: ${inventoryBatch.batchNumber})`
    : `Batch: ${inventoryBatch.batchNumber}`;

  return (
    <Modal
      icon={SlidersHorizontal}
      tone="warning"
      isOpen={isOpen}
      onClose={onClose}
      title="Stock Adjustment"
      subtitle={`Adjust stock balance for ${medicineName}`}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isLoading || isSubmitting}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} isLoading={isLoading || isSubmitting} leftIcon={Wrench}>
            Apply Adjustment
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {/* Batch Info Header */}
        <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/30 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-amber-900 dark:text-amber-300">Current Stock Balance</span>
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{currentQty} Units Available</h4>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block font-mono">Expiry: {inventoryBatch.expiryDate?.slice(0, 10)}</span>
          </div>
        </div>

        {/* Adjustment Type Selector */}
        <Select
          label="Adjustment Reason *"
          options={[
            { value: 'Damaged', label: 'Damaged Stock / Broken Vials' },
            { value: 'Expired', label: 'Expired Stock Removal' },
            { value: 'Lost', label: 'Lost / Missing Units' },
            { value: 'Correction', label: 'Audit Count Correction' },
            { value: 'Manual Update', label: 'Manual Update' },
          ]}
          value={adjustmentType}
          onChange={(e) => setAdjustmentType(e.target.value)}
        />

        {/* New Available Quantity Input */}
        <div className="space-y-1">
          <Input
            label="New Available Quantity *"
            type="number"
            min="0"
            step="1"
            max={reduceOnly ? currentQty : undefined}
            inputMode="numeric"
            error={error || undefined}
            value={newAvailableQuantity}
            onKeyDown={(e) => {
              if (['.', ',', 'e', 'E', '-', '+'].includes(e.key)) e.preventDefault();
            }}
            onChange={(e) => setNewAvailableQuantity(e.target.value.replace(/[^\d]/g, ''))}
          />
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
            <span>Adjustment Difference:</span>
            <span className={`font-mono font-bold ${qtyDiff < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {qtyDiff > 0 ? `+${qtyDiff}` : qtyDiff} Units
            </span>
          </div>
        </div>

        {/* Adjustment Remarks */}
        <Textarea
          label="Adjustment Remarks / Explanation *"
          placeholder="e.g. 5 vials damaged during rack cleaning"
          rows={2}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </form>
    </Modal>
  );
};

export default StockAdjustmentModal;
