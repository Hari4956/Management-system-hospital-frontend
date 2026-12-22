import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, UserPlus, UserPen } from 'lucide-react';
import { getPatientName } from '../utils/patientHelpers';

const patientSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
  gender: z.enum(['Male', 'Female', 'Other']),
  dateOfBirth: z.string().optional(),
  age: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
    z
      .number({ error: 'Age is required' })
      .int('Age must be a whole number')
      .min(0, 'Age cannot be negative')
      .max(150, 'Age looks invalid')
  ),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown']),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9\s-]{8,14}$/, 'Valid 10-digit mobile number is required'),
  email: z.string().email('Invalid email address').or(z.literal('')),
  address: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  allergies: z.string().optional(),
  medicalNotes: z.string().optional(),
  status: z.enum(['Active', 'Inactive']),
});

export const PatientFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  duplicateWarning = null,
  onForceSubmit = null,
  isLoading = false,
}) => {
  const isEditing = !!initialData;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      gender: 'Male',
      dateOfBirth: '',
      age: '',
      bloodGroup: 'Unknown',
      phone: '',
      email: '',
      address: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      allergies: '',
      medicalNotes: '',
      status: 'Active',
    },
  });

  const dobValue = watch('dateOfBirth');

  // Auto-calculate age when DOB changes
  useEffect(() => {
    if (dobValue) {
      const birthDate = new Date(dobValue);
      const today = new Date();
      if (!isNaN(birthDate.getTime())) {
        let computedAge = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          computedAge--;
        }
        if (computedAge >= 0) {
          setValue('age', computedAge);
        }
      }
    }
  }, [dobValue, setValue]);

  useEffect(() => {
    if (initialData) {
      reset({
        firstName: initialData.firstName || '',
        lastName: initialData.lastName || '',
        gender: initialData.gender || 'Male',
        dateOfBirth: initialData.dateOfBirth ? initialData.dateOfBirth.slice(0, 10) : '',
        age: initialData.age ?? '',
        bloodGroup: initialData.bloodGroup || 'Unknown',
        phone: initialData.phone || '',
        email: initialData.email || '',
        address: initialData.address || '',
        emergencyContactName: initialData.emergencyContactName || '',
        emergencyContactPhone: initialData.emergencyContactPhone || '',
        allergies: initialData.allergies || '',
        medicalNotes: initialData.medicalNotes || '',
        status: initialData.status || 'Active',
      });
    } else {
      reset({
        firstName: '',
        lastName: '',
        gender: 'Male',
        dateOfBirth: '',
        age: '',
        bloodGroup: 'Unknown',
        phone: '',
        email: '',
        address: '',
        emergencyContactName: '',
        emergencyContactPhone: '',
        allergies: '',
        medicalNotes: '',
        status: 'Active',
      });
    }
  }, [initialData, isOpen, reset]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const runSubmit = (fn) => async (data) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await fn(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = runSubmit((data) => onSubmit(data));
  const handleForce = runSubmit((data) => onForceSubmit && onForceSubmit(data));
  const busy = isLoading || isSubmitting;

  return (
    <Modal
      icon={isEditing ? UserPen : UserPlus}
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Patient - ${getPatientName(initialData)}` : 'Register New Patient'}
      subtitle={isEditing ? `Patient ID: ${initialData.patientId}` : 'Patient ID format: PAT-000001 (Auto-generated)'}
      maxWidth="max-w-3xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={busy}>
            Cancel
          </Button>
          {duplicateWarning ? (
            <Button variant="danger" size="sm" onClick={handleSubmit(handleForce)} isLoading={busy}>
              Register Duplicate Anyway
            </Button>
          ) : (
            <Button size="sm" onClick={handleSubmit(handleFormSubmit)} isLoading={busy}>
              {isEditing ? 'Save Changes' : 'Register Patient'}
            </Button>
          )}
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit(duplicateWarning ? handleForce : handleFormSubmit)}>
        {/* Duplicate Warning Alert */}
        {duplicateWarning && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-3 animate-fade-in">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold">Possible Duplicate Patient Record Detected</h4>
              <p className="mt-0.5">{duplicateWarning}</p>
            </div>
          </div>
        )}

        {/* Name & Demographics */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Input
            label="First Name *"
            placeholder="e.g. Ramesh"
            error={errors.firstName?.message}
            {...register('firstName')}
          />

          <Input
            label="Last Name"
            placeholder="e.g. Kumar"
            error={errors.lastName?.message}
            {...register('lastName')}
          />

          <Select
            label="Gender *"
            options={[
              { value: 'Male', label: 'Male' },
              { value: 'Female', label: 'Female' },
              { value: 'Other', label: 'Other' },
            ]}
            error={errors.gender?.message}
            {...register('gender')}
          />

          <Select
            label="Blood Group *"
            options={[
              { value: 'A+', label: 'A+' },
              { value: 'A-', label: 'A-' },
              { value: 'B+', label: 'B+' },
              { value: 'B-', label: 'B-' },
              { value: 'AB+', label: 'AB+' },
              { value: 'AB-', label: 'AB-' },
              { value: 'O+', label: 'O+' },
              { value: 'O-', label: 'O-' },
              { value: 'Unknown', label: 'Unknown' },
            ]}
            error={errors.bloodGroup?.message}
            {...register('bloodGroup')}
          />
        </div>

        {/* DOB, Age, Phone, Email */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Input
            label="Date of Birth"
            type="date"
            error={errors.dateOfBirth?.message}
            {...register('dateOfBirth')}
          />

          <Input
            label="Age *"
            type="number"
            min="0"
            step="1"
            error={errors.age?.message}
            {...register('age')}
          />

          <Input
            label="Mobile Number *"
            placeholder="9876543210"
            error={errors.phone?.message}
            {...register('phone')}
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="ramesh@gmail.com"
            error={errors.email?.message}
            {...register('email')}
          />
        </div>

        {/* Address */}
        <Textarea
          label="Residential Address"
          placeholder="House #, Street, Area, City, Pincode"
          rows={2}
          error={errors.address?.message}
          {...register('address')}
        />

        {/* Emergency Contact & Medical */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Input
            label="Emergency Contact Name"
            placeholder="Relative / Guardian Name"
            error={errors.emergencyContactName?.message}
            {...register('emergencyContactName')}
          />

          <Input
            label="Emergency Contact Phone"
            placeholder="9876543210"
            error={errors.emergencyContactPhone?.message}
            {...register('emergencyContactPhone')}
          />

          <Input
            label="Known Allergies"
            placeholder="e.g. Penicillin, Dust"
            error={errors.allergies?.message}
            {...register('allergies')}
          />

          <Select
            label="Patient Status"
            options={[
              { value: 'Active', label: 'Active Record' },
              { value: 'Inactive', label: 'Inactive / Discharged' },
            ]}
            error={errors.status?.message}
            {...register('status')}
          />
        </div>

        {/* Medical Notes */}
        <Textarea
          label="Initial Medical Notes"
          placeholder="e.g. History of Hypertension, Diabetes"
          rows={2}
          error={errors.medicalNotes?.message}
          {...register('medicalNotes')}
        />
      </form>
    </Modal>
  );
};

export default PatientFormModal;
