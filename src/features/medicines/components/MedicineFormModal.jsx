import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { Pill } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';

const medicineSchema = z
  .object({
    medicineName: z.string().min(1, 'Medicine name is required'),
    genericName: z.string().optional(),
    brandName: z.string().optional(),
    category: z.string().min(1, 'Category is required'),
    supplierId: z.string().optional(),
    supplierName: z.string().optional(),
    manufacturer: z.string().optional(),
    medicineType: z.enum(['Tablet', 'Capsule', 'Syrup', 'Injection', 'Cream', 'Drops', 'Powder', 'Inhaler', 'Other']),
    strength: z.string().optional(),
    unit: z.enum(['Tablet', 'Capsule', 'Bottle', 'Tube', 'Piece', 'Strip', 'Vial']),
    barcode: z.string().optional(),
    hsnCode: z.string().optional(),
    gst: z.coerce.number().min(0, 'GST cannot be negative').max(28, 'GST max 28%'),
    purchasePrice: z.coerce.number().min(0.01, 'Purchase price must be greater than zero'),
    sellingPrice: z.coerce.number().min(0.01, 'Selling price must be greater than zero'),
    mrp: z.coerce.number().min(0, 'MRP cannot be negative'),
    minimumStock: z.coerce.number().int('Minimum stock must be a whole number').min(0, 'Minimum stock cannot be negative'),
    description: z.string().optional(),
    status: z.enum(['Active', 'Inactive']),
  })
  .refine((data) => data.mrp >= data.sellingPrice, {
    message: 'MRP cannot be less than Selling Price',
    path: ['mrp'],
  })
  .refine((data) => data.mrp >= data.purchasePrice, {
    message: 'MRP cannot be less than Purchase Price',
    path: ['mrp'],
  });

const optStr = (v) => (v === undefined || v === null ? '' : v);

const buildDefaults = (initialData, categories, suppliers = []) => {
  if (initialData) {
    const rawSupId =
      initialData.supplierId && typeof initialData.supplierId === 'object'
        ? initialData.supplierId._id
        : initialData.supplierId;
    const matchedByName =
      !rawSupId && initialData.supplierName
        ? suppliers.find((s) => s.supplierName?.toLowerCase() === initialData.supplierName.trim().toLowerCase())?._id
        : '';
    return {
      medicineName: initialData.medicineName || '',
      genericName: initialData.genericName || '',
      brandName: initialData.brandName || '',
      category: initialData.category || '',
      supplierId: rawSupId || matchedByName || '',
      supplierName: initialData.supplierId?.supplierName || initialData.supplierName || '',
      manufacturer: initialData.manufacturer || '',
      medicineType: initialData.medicineType || 'Tablet',
      strength: initialData.strength || '',
      unit: initialData.unit || 'Strip',
      barcode: initialData.barcode || '',
      hsnCode: initialData.hsnCode || '',
      gst: initialData.gst ?? 12,
      purchasePrice: optStr(initialData.purchasePrice),
      sellingPrice: optStr(initialData.sellingPrice),
      mrp: optStr(initialData.mrp),
      minimumStock: initialData.minimumStock ?? 0,
      description: initialData.description || '',
      status: initialData.status || 'Active',
    };
  }
  return {
    medicineName: '',
    genericName: '',
    brandName: '',
    category: categories.length > 0 ? categories[0] : '',
    supplierId: '',
    supplierName: '',
    manufacturer: '',
    medicineType: 'Tablet',
    strength: '',
    unit: 'Strip',
    barcode: '',
    hsnCode: '',
    gst: 12,
    purchasePrice: '',
    sellingPrice: '',
    mrp: '',
    minimumStock: 0,
    description: '',
    status: 'Active',
  };
};

export const MedicineFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  categories = [],
  suppliers = [],
  isLoading = false,
}) => {
  const isEditing = !!initialData;

  // The parent mounts this per open (keyed by record), so defaults are computed once.
  // Reading them in an effect keyed on `categories` used to wipe user input when categories loaded.
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(medicineSchema),
    defaultValues: buildDefaults(initialData, categories, suppliers),
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialSupplierObj =
    initialData?.supplierId && typeof initialData.supplierId === 'object' ? initialData.supplierId : null;

  const supplierOptions = [
    { value: '', label: 'Select Supplier (Optional)' },
    ...suppliers.map((s) => ({ value: s._id, label: s.supplierName })),
    ...(initialSupplierObj && !suppliers.some((s) => s._id === initialSupplierObj._id)
      ? [
          {
            value: initialSupplierObj._id,
            label: `${initialSupplierObj.supplierName}${initialSupplierObj.status && initialSupplierObj.status !== 'Active' ? ` (${initialSupplierObj.status})` : ''}`,
          },
        ]
      : []),
  ];

  const handleFormSubmit = async (data) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const selectedSup =
        suppliers.find((s) => s._id === data.supplierId) ||
        (initialSupplierObj && initialSupplierObj._id === data.supplierId ? initialSupplierObj : null);
      await onSubmit({
        ...data,
        supplierId: data.supplierId || '',
        supplierName: selectedSup ? selectedSup.supplierName : '',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  const busy = isLoading || isSubmitting;

  const categoryOptions = Array.from(
    new Set([...categories, ...(initialData?.category ? [initialData.category] : [])])
  ).map((c) => ({ value: c, label: c }));

  return (
    <Modal
      icon={Pill}
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Medicine - ${initialData.medicineName}` : 'Catalog New Medicine'}
      subtitle={isEditing ? `Medicine ID: ${initialData.medicineId}` : 'Medicine ID format: MED-000001 (Auto-generated)'}
      maxWidth="max-w-3xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={busy}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit(handleFormSubmit)} isLoading={busy}>
            {isEditing ? 'Save Changes' : 'Catalog Medicine'}
          </Button>
        </>
      }
    >
      <form className="space-y-4">
        {/* Name, Generic & Brand */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Medicine Name *"
            placeholder="e.g. Amoxicillin"
            error={errors.medicineName?.message}
            {...register('medicineName')}
          />

          <Input
            label="Generic Name"
            placeholder="e.g. Amoxicillin Trihydrate"
            error={errors.genericName?.message}
            {...register('genericName')}
          />

          <Input
            label="Brand Name"
            placeholder="e.g. Mox 500"
            error={errors.brandName?.message}
            {...register('brandName')}
          />
        </div>

        {/* Category, Supplier, Manufacturer */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="Category *"
            options={categoryOptions}
            error={errors.category?.message}
            {...register('category')}
          />

          <Select
            label="Supplier Name"
            placeholder=""
            options={supplierOptions}
            error={errors.supplierId?.message}
            {...register('supplierId')}
          />

          <Input
            label="Manufacturer"
            placeholder="e.g. Cipla Ltd"
            error={errors.manufacturer?.message}
            {...register('manufacturer')}
          />
        </div>

        {/* Dosage Type, Unit, Strength */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="Dosage Type"
            options={[
              { value: 'Tablet', label: 'Tablet' },
              { value: 'Capsule', label: 'Capsule' },
              { value: 'Syrup', label: 'Syrup' },
              { value: 'Injection', label: 'Injection' },
              { value: 'Cream', label: 'Cream' },
              { value: 'Drops', label: 'Drops' },
              { value: 'Powder', label: 'Powder' },
              { value: 'Inhaler', label: 'Inhaler' },
              { value: 'Other', label: 'Other' },
            ]}
            error={errors.medicineType?.message}
            {...register('medicineType')}
          />

          <Select
            label="Unit Packaging"
            options={[
              { value: 'Strip', label: 'Strip' },
              { value: 'Tablet', label: 'Tablet' },
              { value: 'Capsule', label: 'Capsule' },
              { value: 'Bottle', label: 'Bottle' },
              { value: 'Tube', label: 'Tube' },
              { value: 'Piece', label: 'Piece' },
              { value: 'Vial', label: 'Vial' },
            ]}
            error={errors.unit?.message}
            {...register('unit')}
          />

          <Input
            label="Strength / Vol"
            placeholder="500mg / 100ml"
            error={errors.strength?.message}
            {...register('strength')}
          />
        </div>

        {/* Barcode, HSN, GST */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Barcode EAN/UPC"
            placeholder="8901234567890"
            error={errors.barcode?.message}
            {...register('barcode')}
          />

          <Input
            label="HSN Code"
            placeholder="3004"
            error={errors.hsnCode?.message}
            {...register('hsnCode')}
          />

          <Input
            label="GST Rate (%)"
            type="number"
            placeholder="12"
            error={errors.gst?.message}
            {...register('gst')}
          />
        </div>

        {/* Pricing Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Input
            label="Purchase Price (₹)"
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
            error={errors.sellingPrice?.message}
            {...register('sellingPrice')}
          />

          <Input
            label="MRP (₹) *"
            type="number"
            step="0.01"
            placeholder="50.00"
            error={errors.mrp?.message}
            {...register('mrp')}
          />

          <Input
            label="Minimum Alert Stock"
            type="number"
            placeholder="50"
            error={errors.minimumStock?.message}
            {...register('minimumStock')}
          />
        </div>

        {/* Description & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Textarea
              label="Description / Usage Notes"
              placeholder="e.g. Broad-spectrum antibiotic for bacterial infections"
              rows={2}
              error={errors.description?.message}
              {...register('description')}
            />
          </div>

          <Select
            label="Catalog Status"
            options={[
              { value: 'Active', label: 'Active Catalog' },
              { value: 'Inactive', label: 'Inactive / Discontinued' },
            ]}
            error={errors.status?.message}
            {...register('status')}
          />
        </div>
      </form>
    </Modal>
  );
};

export default MedicineFormModal;
