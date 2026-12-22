import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { ArrowLeftRight, Undo2 } from 'lucide-react';
import purchaseService from '../services/purchaseService';
import { showToast } from '@/utils/toastUtility';
import { errorText } from '@/features/patients/utils/listHelpers';

// Received = purchased + free units; free units can be returned too (at ₹0 value).
const returnableQty = (it) =>
  Math.max(0, (Number(it.quantity) || 0) + (Number(it.freeQuantity) || 0) - (Number(it.returnedQuantity) || 0));

/** Parent mounts this per purchase, so state starts fresh each time it opens. */
export const PurchaseReturnModal = ({
  isOpen,
  onClose,
  onSubmit,
  purchaseData = null,
  isLoading = false,
}) => {
  const [items, setItems] = useState([]);
  const [returnQtyMap, setReturnQtyMap] = useState({});
  const [remarks, setRemarks] = useState('Damaged / Defective goods returned to vendor');
  const [isFetching, setIsFetching] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const purchaseId = purchaseData?._id;

  useEffect(() => {
    if (!purchaseId || !isOpen) return undefined;
    let active = true;
    (async () => {
      setIsFetching(true);
      setLoadError('');
      try {
        const response = await purchaseService.getPurchaseById(purchaseId);
        if (!active) return;
        const medItems = response?.data?.items || [];
        setItems(medItems);
        setReturnQtyMap({});
      } catch (err) {
        if (!active) return;
        setItems([]);
        const msg = errorText(err, 'Could not load purchase items');
        setLoadError(msg);
        showToast.error(msg);
      } finally {
        if (active) setIsFetching(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [purchaseId, isOpen]);

  if (!purchaseData) return null;

  const isCancelled = purchaseData.status === 'Cancelled';
  const itemName = (it) => it.medicineId?.medicineName || it.description || 'Medicine';

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (isSubmitting) return;
    if (isCancelled) {
      showToast.error('Cancelled purchases cannot be returned');
      return;
    }

    for (const it of items) {
      const raw = returnQtyMap[it._id];
      if (raw === undefined || raw === '') continue;
      const q = Number(raw);
      if (!Number.isInteger(q) || q < 0) {
        showToast.error(`Return quantity for ${itemName(it)} must be a whole number`);
        return;
      }
      if (q > returnableQty(it)) {
        showToast.error(`At most ${returnableQty(it)} unit(s) of ${itemName(it)} can be returned`);
        return;
      }
    }

    const returnItems = items
      .map((it) => ({ itemId: it._id, returnQuantity: Number(returnQtyMap[it._id] || 0) }))
      .filter((r) => r.returnQuantity > 0);

    if (returnItems.length === 0) {
      showToast.error('Please specify return quantity for at least one line item');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        id: purchaseData._id,
        returnItems,
        remarks,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const nothingReturnable = !isFetching && items.length > 0 && items.every((it) => returnableQty(it) === 0);

  return (
    <Modal
      icon={Undo2}
      tone="warning"
      isOpen={isOpen}
      onClose={onClose}
      title="Purchase Return"
      subtitle={`Return items to supplier for purchase ${purchaseData.purchaseNumber}`}
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isLoading || isSubmitting}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            isLoading={isLoading || isSubmitting}
            isDisabled={isCancelled || isFetching || items.length === 0 || nothingReturnable}
            leftIcon={ArrowLeftRight}
          >
            Process Return & Reduce Stock
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {isCancelled && (
          <p className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold">
            This purchase is cancelled; returns are not allowed.
          </p>
        )}
        <div className="space-y-2">
          <span className="font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px]">
            Specify Items & Quantities to Return
          </span>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 max-h-48 overflow-y-auto">
            {isFetching && <p className="p-2 text-slate-400">Loading purchase items...</p>}
            {!isFetching && loadError && <p className="p-2 text-rose-600">{loadError}</p>}
            {!isFetching && !loadError && items.length === 0 && (
              <p className="p-2 text-slate-400">This purchase has no items to return.</p>
            )}
            {nothingReturnable && <p className="p-2 text-slate-500">All items on this purchase have already been returned.</p>}
            {!isFetching &&
              items.map((it) => {
                const max = returnableQty(it);
                return (
                  <div key={it._id} className="p-2 flex items-center justify-between gap-3">
                    <div>
                      <h5 className="font-bold text-slate-900 dark:text-slate-100">{itemName(it)}</h5>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Batch: {it.batchNumber || 'N/A'} • Purchased: {it.quantity}{Number(it.freeQuantity) > 0 ? ` + ${it.freeQuantity} free` : ''}
                        {Number(it.returnedQuantity) > 0 ? ` • Returned: ${it.returnedQuantity}` : ''} • Max Return: {max}
                      </span>
                    </div>

                    <div className="w-24">
                      <Input
                        type="number"
                        min="0"
                        step="1"
                        max={max}
                        disabled={max === 0 || isCancelled}
                        value={returnQtyMap[it._id] ?? ''}
                        placeholder="0"
                        onChange={(e) => {
                          const v = e.target.value.replace(/[^\d]/g, '');
                          const clamped = v === '' ? '' : String(Math.min(parseInt(v, 10), max));
                          setReturnQtyMap((prev) => ({ ...prev, [it._id]: clamped }));
                        }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        <Textarea
          label="Return Reason / Remarks"
          placeholder="e.g. Expired / damaged seals returned to distributor"
          rows={2}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </form>
    </Modal>
  );
};

export default PurchaseReturnModal;
