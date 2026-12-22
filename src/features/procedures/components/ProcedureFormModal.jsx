import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';

const procedureSchema = z.object({
  procedureName: z.string().min(1, 'Procedure name is required'),
  category: z.string().min(1, 'Category is required'),
  department: z.string().optional(),
  durationMinutes: z.coerce.number().int('Duration must be a whole number').min(0, 'Duration cannot be negative'),
  price: z.coerce.number().min(0, 'Price cannot be negative'),
  gst: z.coerce.number().min(0, 'GST cannot be negative').max(28, 'GST max 28%'),
  description: z.string().optional(),
  status: z.enum(['Active', 'Inactive']),
});

const optStr = (v) => (v === undefined || v === null ? '' : v);

const buildDefaults = (initialData, categories) => {
  if (initialData) {
    return {
      procedureName: initialData.procedureName || '',
      category: initialData.category || '',
      department: initialData.department || '',
      durationMinutes: initialData.durationMinutes ?? 30,
      price: optStr(initialData.price),
      gst: initialData.gst ?? 18,
      description: initialData.description || '',
      status: initialData.status || 'Active',
    };
  }
  return {
    procedureName: '',
    category: categories.length > 0 ? categories[0] : 'Aesthetic Dermatology',
    department: '',
    durationMinutes: 30,
    price: '',
    gst: 18,
    description: '',
    status: 'Active',
  };
};

export const ProcedureFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  categories = [],
  departments = [],
  isLoading = false,
}) => {
  const isEditing = !!initialData;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(procedureSchema),
    defaultValues: buildDefaults(initialData, categories),
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFormSubmit = async (data) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSubmit(data);
    } finally {
      setIsSubmitting(false);
    }
  };
  const busy = isLoading || isSubmitting;

  const categoryOptions = Array.from(
    new Set([...categories, ...(initialData?.category ? [initialData.category] : [])])
  ).map((c) => ({ value: c, label: c }));

  const departmentNames = Array.from(
    new Set([
      ...departments.map((d) => (typeof d === 'string' ? d : d.name)).filter(Boolean),
      ...(initialData?.department ? [initialData.department] : []),
    ])
  );
  const departmentOptions = [
    { value: '', label: 'All / Unassigned' },
    ...departmentNames.map((name) => ({ value: name, label: name })),
  ];

  return (
    <Modal
      icon={Sparkles}
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Procedure - ${initialData.procedureName}` : 'Add New Procedure'}
      subtitle={isEditing ? `Procedure ID: ${initialData.procedureId}` : 'Procedure ID format: PROC-000001 (Auto-generated)'}
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={busy}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit(handleFormSubmit)} isLoading={busy}>
            {isEditing ? 'Save Changes' : 'Save Procedure'}
          </Button>
        </>
      }
    >
      <form className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Procedure Name *"
            placeholder="e.g. HydraFacial MD / Laser Hair Reduction"
            error={errors.procedureName?.message}
            {...register('procedureName')}
          />

          <Select
            label="Category *"
            options={categoryOptions}
            error={errors.category?.message}
            {...register('category')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="Department"
            placeholder=""
            options={departmentOptions}
            error={errors.department?.message}
            {...register('department')}
          />

          <Input
            label="Duration (Minutes)"
            type="number"
            placeholder="30"
            error={errors.durationMinutes?.message}
            {...register('durationMinutes')}
          />

          <Select
            label="Status"
            options={[
              { value: 'Active', label: 'Active Procedure' },
              { value: 'Inactive', label: 'Inactive / Discontinued' },
            ]}
            error={errors.status?.message}
            {...register('status')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Input
            label="Standard Price (₹) *"
            type="number"
            step="0.01"
            placeholder="2500.00"
            error={errors.price?.message}
            {...register('price')}
          />

          <Input
            label="GST Rate (%)"
            type="number"
            step="0.01"
            placeholder="18"
            error={errors.gst?.message}
            {...register('gst')}
          />
        </div>

        <Textarea
          label="Description / Clinical Protocol"
          placeholder="e.g. 45-minute session including cleansing, exfoliation, extraction, and hydration"
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />
      </form>
    </Modal>
  );
};

export default ProcedureFormModal;
