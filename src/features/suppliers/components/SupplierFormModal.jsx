import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { Truck } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';

const supplierSchema = z.object({
  supplierName: z.string().min(1, 'Supplier name is required'),
  companyName: z.string().optional(),
  contactPerson: z.string().optional(),
  phone: z.string().min(10, 'Valid 10-digit mobile number is required'),
  alternativePhone: z.string().optional(),
  email: z.string().email('Invalid email address').or(z.literal('')),
  gstNumber: z.string().optional(),
  drugLicenseNumber: z.string().optional(),
  panNumber: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
  paymentTerms: z.enum(['Cash', '7 Days', '15 Days', '30 Days', '45 Days', '60 Days']),
  creditLimit: z.coerce.number().min(0, 'Credit limit cannot be negative'),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  ifscCode: z.string().optional(),
  remarks: z.string().optional(),
  status: z.enum(['Active', 'Inactive']),
});

export const SupplierFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  isLoading = false,
}) => {
  const isEditing = !!initialData;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      supplierName: '',
      companyName: '',
      contactPerson: '',
      phone: '',
      alternativePhone: '',
      email: '',
      gstNumber: '',
      drugLicenseNumber: '',
      panNumber: '',
      address: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
      paymentTerms: '30 Days',
      creditLimit: 100000,
      bankName: '',
      accountNumber: '',
      ifscCode: '',
      remarks: '',
      status: 'Active',
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        supplierName: initialData.supplierName || '',
        companyName: initialData.companyName || '',
        contactPerson: initialData.contactPerson || '',
        phone: initialData.phone || '',
        alternativePhone: initialData.alternativePhone || '',
        email: initialData.email || '',
        gstNumber: initialData.gstNumber || '',
        drugLicenseNumber: initialData.drugLicenseNumber || '',
        panNumber: initialData.panNumber || '',
        address: initialData.address || '',
        city: initialData.city || '',
        state: initialData.state || '',
        postalCode: initialData.postalCode || '',
        country: initialData.country || 'India',
        paymentTerms: initialData.paymentTerms || '30 Days',
        creditLimit: initialData.creditLimit ?? 0,
        bankName: initialData.bankName || '',
        accountNumber: initialData.accountNumber || '',
        ifscCode: initialData.ifscCode || '',
        remarks: initialData.remarks || '',
        status: initialData.status || 'Active',
      });
    } else {
      reset({
        supplierName: '',
        companyName: '',
        contactPerson: '',
        phone: '',
        alternativePhone: '',
        email: '',
        gstNumber: '',
        drugLicenseNumber: '',
        panNumber: '',
        address: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        paymentTerms: '30 Days',
        creditLimit: 100000,
        bankName: '',
        accountNumber: '',
        ifscCode: '',
        remarks: '',
        status: 'Active',
      });
    }
  }, [initialData, isOpen, reset]);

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

  return (
    <Modal
      icon={Truck}
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Supplier - ${initialData.supplierName}` : 'Register New Vendor Supplier'}
      subtitle={isEditing ? `Supplier ID: ${initialData.supplierId}` : 'Supplier ID format: SUP-000001 (Auto-generated)'}
      maxWidth="max-w-3xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={busy}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit(handleFormSubmit)} isLoading={busy}>
            {isEditing ? 'Save Changes' : 'Register Supplier'}
          </Button>
        </>
      }
    >
      <form className="space-y-4 pr-1">
        {/* Name, Company, Contact Person */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Supplier Name *"
            placeholder="e.g. Cipla Pharma Distributors"
            error={errors.supplierName?.message}
            {...register('supplierName')}
          />

          <Input
            label="Company Name"
            placeholder="e.g. Cipla Healthcare Ltd"
            error={errors.companyName?.message}
            {...register('companyName')}
          />

          <Input
            label="Contact Person"
            placeholder="e.g. Rajesh Kumar"
            error={errors.contactPerson?.message}
            {...register('contactPerson')}
          />
        </div>

        {/* Phone, Alt Phone, Email */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Mobile Number *"
            placeholder="9876543210"
            error={errors.phone?.message}
            {...register('phone')}
          />

          <Input
            label="Alternative Phone"
            placeholder="011-23456789"
            error={errors.alternativePhone?.message}
            {...register('alternativePhone')}
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="rajesh@cipladist.com"
            error={errors.email?.message}
            {...register('email')}
          />
        </div>

        {/* GST, Drug License, PAN */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Input
            label="GSTIN Number"
            placeholder="07AAAAA0000A1Z5"
            error={errors.gstNumber?.message}
            {...register('gstNumber')}
          />

          <Input
            label="Drug License Number"
            placeholder="DL-2024-88910"
            error={errors.drugLicenseNumber?.message}
            {...register('drugLicenseNumber')}
          />

          <Input
            label="PAN Card Number"
            placeholder="ABCDE1234F"
            error={errors.panNumber?.message}
            {...register('panNumber')}
          />
        </div>

        {/* Address, City, State, Postal Code */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <Input
              label="City & Area"
              placeholder="e.g. Sector 18, Noida"
              error={errors.city?.message}
              {...register('city')}
            />
          </div>

          <Input
            label="State"
            placeholder="e.g. Uttar Pradesh"
            error={errors.state?.message}
            {...register('state')}
          />

          <Input
            label="Postal Code"
            placeholder="201301"
            error={errors.postalCode?.message}
            {...register('postalCode')}
          />
        </div>

        {/* Credit Terms & Credit Limit */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Select
            label="Payment Terms"
            options={[
              { value: 'Cash', label: 'Cash / Immediate' },
              { value: '7 Days', label: '7 Days Credit' },
              { value: '15 Days', label: '15 Days Credit' },
              { value: '30 Days', label: '30 Days Credit' },
              { value: '45 Days', label: '45 Days Credit' },
              { value: '60 Days', label: '60 Days Credit' },
            ]}
            error={errors.paymentTerms?.message}
            {...register('paymentTerms')}
          />

          <Input
            label="Credit Limit (₹)"
            type="number"
            placeholder="100000"
            error={errors.creditLimit?.message}
            {...register('creditLimit')}
          />

          <Select
            label="Supplier Status"
            options={[
              { value: 'Active', label: 'Active Vendor' },
              { value: 'Inactive', label: 'Inactive / Blacklisted' },
            ]}
            error={errors.status?.message}
            {...register('status')}
          />
        </div>

        {/* Banking Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Input
            label="Bank Name"
            placeholder="e.g. HDFC Bank"
            error={errors.bankName?.message}
            {...register('bankName')}
          />

          <Input
            label="Account Number"
            placeholder="50100234567890"
            error={errors.accountNumber?.message}
            {...register('accountNumber')}
          />

          <Input
            label="IFSC Code"
            placeholder="HDFC0001234"
            error={errors.ifscCode?.message}
            {...register('ifscCode')}
          />
        </div>

        {/* Remarks */}
        <Textarea
          label="Remarks / Supplier Notes"
          placeholder="e.g. Primary distributor for antibiotics and critical ICU injections"
          rows={2}
          error={errors.remarks?.message}
          {...register('remarks')}
        />
      </form>
    </Modal>
  );
};

export default SupplierFormModal;
