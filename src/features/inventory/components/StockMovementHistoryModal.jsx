import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { ArrowUpRight, ArrowDownLeft, History } from 'lucide-react';
import { errorText } from '@/features/patients/utils/listHelpers';
import inventoryService from '../services/inventoryService';
import { formatDate } from '@/utils/dateFormatter';

export const StockMovementHistoryModal = ({ isOpen, onClose, inventoryBatch = null }) => {
  const [movements, setMovements] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const batchId = inventoryBatch?._id;

  useEffect(() => {
    if (!batchId || !isOpen) return undefined;
    let active = true;
    setMovements([]);
    setLoadError('');
    setIsLoading(true);
    (async () => {
      try {
        const response = await inventoryService.getStockHistory({ inventoryId: batchId, limit: 100 });
        if (active) setMovements(response?.data || []);
      } catch (error) {
        if (active) setLoadError(errorText(error, 'Could not load stock history'));
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [batchId, isOpen]);

  if (!inventoryBatch) return null;

  const medicineName = inventoryBatch.medicineId
    ? `${inventoryBatch.medicineId.medicineName}`
    : 'Medicine';

  return (
    <Modal
      icon={History}
      tone="info"
      isOpen={isOpen}
      onClose={onClose}
      title="Stock Movement Audit Trail"
      subtitle={`History timeline for ${medicineName} (Batch: ${inventoryBatch.batchNumber})`}
      maxWidth="max-w-xl"
      footer={
        <Button size="sm" onClick={onClose}>
          Close Audit Trail
        </Button>
      }
    >
      <div className="space-y-3 text-xs">
        {isLoading ? (
          <div className="p-6 text-center text-slate-500">Loading audit history...</div>
        ) : loadError ? (
          <div className="p-6 text-center text-rose-600 font-semibold">{loadError}</div>
        ) : movements.length === 0 ? (
          <div className="p-6 text-center text-slate-500">No recorded stock movements for this batch.</div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 max-h-80 overflow-y-auto">
            {movements.map((mov) => {
              const isPositive = mov.quantity > 0;
              return (
                <div key={mov._id} className="p-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        isPositive
                          ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-600'
                          : 'bg-rose-50 dark:bg-rose-950 text-rose-600'
                      }`}
                    >
                      {isPositive ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-slate-100">{mov.movementType}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{formatDate(mov.createdAt, 'short')}</span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">{mov.remarks || 'Stock transaction'}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className={`font-mono font-extrabold text-sm block ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {isPositive ? `+${mov.quantity}` : mov.quantity}
                    </span>
                    <span className="text-[10px] text-slate-400">{mov.performedBy?.name ? `By ${mov.performedBy.name}` : ''}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default StockMovementHistoryModal;
