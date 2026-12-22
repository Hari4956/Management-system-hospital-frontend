import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Pill, Barcode } from 'lucide-react';

export const MedicineDetailsModal = ({ isOpen, onClose, medicineData }) => {
  if (!medicineData) return null;

  const sellingPrice = medicineData.sellingPrice || 0;
  const purchasePrice = medicineData.purchasePrice || 0;
  const mrp = medicineData.mrp || sellingPrice;
  const marginPercent = purchasePrice > 0 ? (((sellingPrice - purchasePrice) / purchasePrice) * 100).toFixed(1) : '0.0';

  return (
    <Modal
      icon={Pill}
      isOpen={isOpen}
      onClose={onClose}
      title={`Medicine Catalog - ${medicineData.medicineName}`}
      subtitle={`Medicine ID: ${medicineData.medicineId}`}
      maxWidth="max-w-xl"
      footer={
        <Button size="sm" onClick={onClose}>
          Close Catalog Details
        </Button>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Header Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center justify-center shrink-0 shadow-md">
              <Pill className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {medicineData.medicineName}
                </h3>
                <Badge variant={medicineData.status === 'Active' ? 'success' : 'danger'} dot>
                  {medicineData.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Category: <strong className="text-slate-800 dark:text-slate-200">{medicineData.category}</strong> • {medicineData.medicineType} ({medicineData.strength})
              </p>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold text-right border border-emerald-200 dark:border-emerald-800">
            ₹{sellingPrice.toFixed(2)} / {medicineData.unit}
          </div>
        </div>

        {/* Price & GST Card */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Selling Price</span>
            <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">₹{sellingPrice.toFixed(2)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">MRP</span>
            <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">₹{mrp.toFixed(2)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Purchase Price</span>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">₹{purchasePrice.toFixed(2)}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Profit Margin</span>
            <p className="text-sm font-bold text-primary-600 dark:text-primary-400">+{marginPercent}%</p>
          </div>
        </div>

        {/* Detailed Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400">Generic Formula Name</span>
            <p className="font-bold text-slate-800 dark:text-slate-200">{medicineData.genericName || '—'}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400">Brand Name</span>
            <p className="font-bold text-slate-800 dark:text-slate-200">{medicineData.brandName || '—'}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400">Supplier Name</span>
            <p className="font-bold text-slate-800 dark:text-slate-200">
              {medicineData.supplierId?.supplierName || medicineData.supplierName || '—'}
            </p>
          </div>

          <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400">Manufacturer</span>
            <p className="font-bold text-slate-800 dark:text-slate-200">{medicineData.manufacturer || '—'}</p>
          </div>

          <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 sm:col-span-2">
            <span className="text-slate-400">HSN & GST Rate</span>
            <p className="font-bold text-slate-800 dark:text-slate-200">HSN: {medicineData.hsnCode || '—'} • GST: {medicineData.gst ?? '—'}%</p>
          </div>
        </div>

        {/* Description / Usage Notes */}
        {medicineData.description && (
          <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 font-bold block">Description / Clinical Usage</span>
            <p className="text-slate-700 dark:text-slate-300">{medicineData.description}</p>
          </div>
        )}

        {/* Barcode & Alert Threshold */}
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Barcode className="w-5 h-5 text-slate-500" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Barcode Data</span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{medicineData.barcode || 'No barcode assigned'}</span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Minimum Stock Threshold</span>
            <span className="font-bold text-amber-600 dark:text-amber-400">{medicineData.minimumStock ?? 0} Units</span>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default MedicineDetailsModal;
