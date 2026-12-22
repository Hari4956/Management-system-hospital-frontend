import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { FieldLabel } from '@/components/ui/FieldLabel';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { Search, UserCheck, Package, PackagePlus } from 'lucide-react';
import medicineService from '@/features/medicines/services/medicineService';
import { showToast } from '@/utils/toastUtility';
import { useDebouncedValue, useLatestRequest, errorText } from '@/features/patients/utils/listHelpers';
import { todayIso } from '@/utils/localDate';

const stockInSchema = z
  .object({
  medicineId: z.string().min(1, 'Medicine selection is required'),
  batchNumber: z.string().min(1, 'Batch number is required'),
  manufacturingDate: z.string().optional(),
  expiryDate: z.string().min(1, 'Expiry date is required'),
  purchasePrice: z.coerce.number().min(0.01, 'Purchase price must be greater than zero'),
  sellingPrice: z.coerce.number().min(0.01, 'Selling price must be greater than zero'),
  quantity: z.coerce.number().int('Quantity must be a whole number').min(1, 'Stock In quantity must be at least 1'),
  rackNumber: z.string().optional(),
  storageLocation: z.string().optional(),
  remarks: z.string().optional(),
  })
  .refine((d) => !d.manufacturingDate || d.manufacturingDate < d.expiryDate, {
    message: 'Expiry must be after manufacturing date',
    path: ['expiryDate'],
  })
  .refine((d) => d.expiryDate > todayIso(), {
    message: 'Expiry date must be in the future',
    path: ['expiryDate'],
  });

export const StockInModal = ({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
}) => {
  const [medSearch, setMedSearch] = useState('');
  const [medResults, setMedResults] = useState([]);
  const [selectedMedText, setSelectedMedText] = useState('');

  const todayStr = todayIso();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(stockInSchema),
    defaultValues: {
      medicineId: '',
      batchNumber: '',
      manufacturingDate: '',
      expiryDate: '',
      purchasePrice: '',
      sellingPrice: '',
      quantity: '',
      rackNumber: '',
      storageLocation: '',
      remarks: '',
    },
  });

  // Autocomplete Medicine Search (debounced, stale responses ignored)
  const debouncedMedSearch = useDebouncedValue(medSearch, 300);
  const medReq = useLatestRequest();
  useEffect(() => {
    const q = debouncedMedSearch.trim();
    const id = medReq.next();
    if (q.length < 2) {
      setMedResults([]);
      return;
    }
    (async () => {
      try {
        const response = await medicineService.getMedicines({ search: q, limit: 10 });
        if (medReq.isLatest(id)) setMedResults(response?.data || []);
      } catch (err) {
        if (!medReq.isLatest(id)) return;
        setMedResults([]);
        showToast.error(errorText(err, 'Medicine search failed'));
      }
    })();
  }, [debouncedMedSearch, medReq]);

  const [selectedMrp, setSelectedMrp] = useState(null);
  const watchedPurchase = Number(watch('purchasePrice'));
  const watchedSelling = Number(watch('sellingPrice'));
  const aboveMrp = selectedMrp > 0 && watchedSelling > selectedMrp;
  const belowCost = watchedPurchase > 0 && watchedSelling > 0 && watchedSelling < watchedPurchase;

  const handleSelectMedicine = (m) => {
    setSelectedMrp(Number(m.mrp) > 0 ? Number(m.mrp) : null);
    setValue('medicineId', m._id);
    setValue('sellingPrice', m.sellingPrice ?? '');
    setValue('purchasePrice', m.purchasePrice ?? '');
    setSelectedMedText(`${m.medicineName} (${m.medicineId})`);
    setMedSearch('');
    setMedResults([]);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleFormSubmit = async (data) => {
    if (isSubmitting) return;
    if (selectedMrp > 0 && Number(data.sellingPrice) > selectedMrp) {
      setError('sellingPrice', { message: `Selling price cannot exceed the MRP of ₹${selectedMrp}` });
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit(data);
    } finally {
      setIsSubmitting(false);
    }
  };
  const busy = isLoading || isSubmitting;

  return (
    <Modal
      icon={PackagePlus}
      tone="success"
      isOpen={isOpen}
      onClose={onClose}
      title="Record Stock In (New Batch)"
      subtitle="Receive and log new pharmaceutical batch stock into hospital inventory"
      maxWidth="max-w-3xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={busy}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit(handleFormSubmit)} isLoading={busy} leftIcon={Package}>
            Record Stock In
          </Button>
        </>
      }
    >
      <form className="space-y-4">
        {/* Medicine Autocomplete Selector */}
        <div className="space-y-1.5 relative">
          <FieldLabel>Select Cataloged Medicine *</FieldLabel>

          {selectedMedText ? (
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/40 text-xs font-bold text-emerald-900 dark:text-emerald-200">
              <span className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>{selectedMedText}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedMedText('');
                  setSelectedMrp(null);
                  setValue('medicineId', '');
                }}
                className="text-xs text-emerald-600 hover:underline cursor-pointer"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="relative">
              <Input
                placeholder="Search cataloged medicine by ID (MED-000001), Name, Generic..."
                value={medSearch}
                onChange={(e) => setMedSearch(e.target.value)}
                leftIcon={Search}
                error={errors.medicineId?.message}
              />

              {medResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 z-50 max-h-48 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl divide-y divide-slate-100 dark:divide-slate-800">
                  {medResults.map((m) => (
                    <button
                      key={m._id}
                      type="button"
                      onClick={() => handleSelectMedicine(m)}
                      className="w-full text-left p-2.5 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-between text-xs cursor-pointer"
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-slate-100">{m.medicineName}</span>
                        <span className="text-slate-400 font-mono ml-2">({m.medicineId})</span>
                      </div>
                      <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">₹{m.sellingPrice}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Batch Number, Stock In Qty, Mfg Date, Expiry */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Input
            label="Batch Number *"
            placeholder="e.g. BATCH-8901"
            error={errors.batchNumber?.message}
            {...register('batchNumber')}
          />

          <Input
            label="Stock In Quantity *"
            type="number"
            min="1"
            step="1"
            error={errors.quantity?.message}
            {...register('quantity')}
          />

          <Input
            label="Manufacturing Date"
            type="date"
            error={errors.manufacturingDate?.message}
            {...register('manufacturingDate')}
          />

          <Input
            label="Expiry Date *"
            type="date"
            min={todayStr}
            error={errors.expiryDate?.message}
            {...register('expiryDate')}
          />
        </div>

        {/* Pricing & Storage */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Input
            label="Purchase Price (₹) *"
            type="number"
            step="0.01"
            placeholder="30.00"
            error={errors.purchasePrice?.message}
            {...register('purchasePrice')}
          />

          <Input
            label="Selling Price (₹) *"
            type="number"
            step="0.01"
            placeholder="45.00"
            error={errors.sellingPrice?.message || (aboveMrp ? `Above the MRP of ₹${selectedMrp}` : undefined)}
            helperText={
              belowCost
                ? 'Warning: below the purchase price (this batch will sell at a loss)'
                : selectedMrp > 0
                  ? `MRP ₹${selectedMrp}`
                  : undefined
            }
            {...register('sellingPrice')}
          />

          <Input
            label="Rack Number"
            placeholder="e.g. Rack A-2"
            error={errors.rackNumber?.message}
            {...register('rackNumber')}
          />

          <Input
            label="Storage Location"
            placeholder="e.g. Main Pharmacy Store"
            error={errors.storageLocation?.message}
            {...register('storageLocation')}
          />
        </div>

        {/* Remarks / Invoice reference */}
        <Textarea
          label="Remarks / Supplier Invoice Reference"
          placeholder="e.g. Received via Purchase Invoice #INV-401 from Cipla Distributor"
          rows={2}
          error={errors.remarks?.message}
          {...register('remarks')}
        />
      </form>
    </Modal>
  );
};

export default StockInModal;
