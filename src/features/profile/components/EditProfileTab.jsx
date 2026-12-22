import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, Lock, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';
import { profileService } from '../services/profileService';
import { ProfileAvatar } from './ProfileAvatar';
import { GENDER_OPTIONS, imageFileToDataUrl, isDoctorRole, toDateInput } from '../profileUtils';

const PHONE_RE = /^\+?\d{10,15}$/;
const stripPhone = (v) => v.replace(/[\s\-().]/g, '');

const buildSchema = () =>
  z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name must be at most 80 characters')
      .regex(/^[\p{L}][\p{L}\p{M} .'-]*$/u, 'Use letters, spaces, dots, apostrophes and hyphens only'),
    phone: z.string().trim().refine((v) => PHONE_RE.test(stripPhone(v)), 'Enter 10-15 digits, optionally starting with +'),
    gender: z.string(),
    dateOfBirth: z.string().refine((v) => {
      if (!v) return true;
      const d = new Date(v);
      if (Number.isNaN(d.getTime()) || d > new Date() || d.getUTCFullYear() < 1900) return false;
      const min = new Date();
      min.setFullYear(min.getFullYear() - 16);
      return d <= min;
    }, 'Enter a real date of birth (at least 16 years ago)'),
    address: z.string().trim().max(300, 'At most 300 characters'),
    qualification: z.string().trim().max(120, 'At most 120 characters'),
    bio: z.string().trim().max(500, 'At most 500 characters'),
    emergencyContactName: z
      .string()
      .trim()
      .refine((v) => v === '' || (v.length >= 2 && v.length <= 80), 'Name must be 2-80 characters'),
    emergencyContactPhone: z
      .string()
      .trim()
      .refine((v) => v === '' || PHONE_RE.test(stripPhone(v)), 'Enter 10-15 digits, optionally starting with +'),
    specialization: z.string().trim().max(80, 'At most 80 characters'),
    registrationNumber: z
      .string()
      .trim()
      .max(40, 'At most 40 characters')
      .regex(/^[A-Za-z0-9/.\- ]*$/, 'Letters, digits, spaces, / . and - only'),
    profilePhoto: z.string(),
  });

const toFormValues = (p) => ({
  name: p.name || '',
  phone: p.phone || '',
  gender: p.gender || '',
  dateOfBirth: toDateInput(p.dateOfBirth),
  address: p.address || '',
  qualification: p.qualification || '',
  bio: p.bio || '',
  emergencyContactName: p.emergencyContactName || '',
  emergencyContactPhone: p.emergencyContactPhone || '',
  specialization: p.specialization || '',
  registrationNumber: p.registrationNumber || '',
  profilePhoto: p.profilePhoto || '',
});

const ReadOnlyField = ({ label, value }) => (
  <div className="space-y-1.5">
    <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
      {label}
      <Lock className="w-3 h-3 text-slate-400" aria-hidden="true" />
    </span>
    <input
      value={value || '—'}
      disabled
      readOnly
      aria-label={label}
      className="block w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/60 px-3.5 py-2 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
    />
  </div>
);

const FormSection = ({ title, description, children }) => (
  <section className="space-y-4">
    <div>
      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h3>
      {description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>}
    </div>
    {children}
  </section>
);

export const EditProfileTab = ({ profile, focusField, onSaved, onDirtyChange }) => {
  const doctor = isDoctorRole(profile);
  const schema = useMemo(buildSchema, []);
  const defaults = useMemo(() => toFormValues(profile), [profile]);
  const photoInputRef = useRef(null);
  const [photoError, setPhotoError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setFocus,
    formState: { errors, isDirty, isSubmitting, dirtyFields },
  } = useForm({ resolver: zodResolver(schema), defaultValues: defaults, mode: 'onBlur' });

  const photo = watch('profilePhoto');
  const name = watch('name');
  const bioLength = (watch('bio') || '').length;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // Clear the page-level guard when this tab unmounts.
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  useEffect(() => {
    if (!focusField) return;
    if (focusField === 'profilePhoto') {
      photoInputRef.current?.parentElement?.querySelector('button')?.focus();
      return;
    }
    const t = setTimeout(() => {
      try {
        setFocus(focusField, { shouldSelect: false });
      } catch {
        /* field not rendered for this role */
      }
    }, 50);
    return () => clearTimeout(t);
  }, [focusField, setFocus]);

  const onPhotoPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError('');
    try {
      const dataUrl = await imageFileToDataUrl(file);
      setValue('profilePhoto', dataUrl, { shouldDirty: true });
    } catch (err) {
      setPhotoError(err.message);
    }
  };

  const onSubmit = async (values) => {
    const payload = {
      name: values.name.trim(),
      phone: stripPhone(values.phone.trim()),
      gender: values.gender,
      dateOfBirth: values.dateOfBirth || null,
      address: values.address.trim(),
      qualification: values.qualification.trim(),
      bio: values.bio.trim(),
      emergencyContactName: values.emergencyContactName.trim(),
      emergencyContactPhone: values.emergencyContactPhone ? stripPhone(values.emergencyContactPhone.trim()) : '',
    };
    if (dirtyFields.profilePhoto) payload.profilePhoto = values.profilePhoto;
    if (doctor) {
      payload.specialization = values.specialization.trim();
      payload.registrationNumber = values.registrationNumber.trim();
    }
    try {
      const res = await profileService.updateProfile(payload);
      const user = res?.data?.user;
      if (user) {
        reset(toFormValues(user));
        onSaved?.(user);
      }
      showToast.success(res?.message || 'Profile updated');
    } catch (err) {
      const fieldErrors = err?.response?.data?.errors;
      showToast.error(
        Array.isArray(fieldErrors) && fieldErrors.length
          ? fieldErrors.map((f) => f.message).join('. ')
          : getErrorMessage(err, 'Could not update your profile')
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Card className="hover:shadow-sm">
        <CardHeader>
          <CardTitle>Edit profile</CardTitle>
          <CardDescription>Keep your details current so colleagues and administrators can reach you.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-8">
          {/* Photo */}
          <FormSection title="Profile photo" description="Square images look best. We resize it to 256×256 before saving.">
            <div className="flex flex-wrap items-center gap-4">
              <ProfileAvatar name={name || profile.name} photo={photo} size="md" className="ring-2" />
              <div className="flex flex-wrap gap-2">
                <input ref={photoInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={onPhotoPick} />
                <Button variant="outline" size="sm" leftIcon={Camera} onClick={() => photoInputRef.current?.click()}>
                  {photo ? 'Change photo' : 'Upload photo'}
                </Button>
                {photo && (
                  <Button variant="ghost" size="sm" leftIcon={Trash2} onClick={() => setValue('profilePhoto', '', { shouldDirty: true })}>
                    Remove
                  </Button>
                )}
              </div>
              {photoError && <p className="w-full text-xs text-rose-600 dark:text-rose-400 font-medium">{photoError}</p>}
            </div>
          </FormSection>

          <FormSection title="Personal details">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input id="pf-name" label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
              <Select id="pf-gender" label="Gender" placeholder="Select gender" options={GENDER_OPTIONS} error={errors.gender?.message} {...register('gender')} />
              <Input id="pf-dob" type="date" label="Date of birth" max={toDateInput(new Date())} error={errors.dateOfBirth?.message} {...register('dateOfBirth')} />
              <Input id="pf-qualification" label="Qualification" placeholder="e.g. MBBS, MD (General Medicine)" error={errors.qualification?.message} {...register('qualification')} />
              <div className="md:col-span-2">
                <Textarea
                  id="pf-bio"
                  label="Short bio"
                  rows={3}
                  placeholder="A line or two about your experience and interests"
                  error={errors.bio?.message}
                  helperText={`${bioLength}/500`}
                  {...register('bio')}
                />
              </div>
            </div>
          </FormSection>

          <FormSection title="Contact">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input id="pf-phone" type="tel" label="Phone" autoComplete="tel" placeholder="+91 98765 43210" error={errors.phone?.message} {...register('phone')} />
              <div className="md:col-span-2">
                <Textarea id="pf-address" label="Address" rows={2} error={errors.address?.message} {...register('address')} />
              </div>
            </div>
          </FormSection>

          <FormSection title="Emergency contact" description="Who should we call if something happens to you at work?">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input id="pf-ec-name" label="Contact name" error={errors.emergencyContactName?.message} {...register('emergencyContactName')} />
              <Input id="pf-ec-phone" type="tel" label="Contact phone" error={errors.emergencyContactPhone?.message} {...register('emergencyContactPhone')} />
            </div>
          </FormSection>

          {doctor && (
            <FormSection title="Clinical details" description="Shown to colleagues and on prescriptions.">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input id="pf-specialization" label="Specialization" placeholder="e.g. Cardiology" error={errors.specialization?.message} {...register('specialization')} />
                <Input id="pf-regno" label="Medical registration no." placeholder="e.g. MCI/12345" error={errors.registrationNumber?.message} {...register('registrationNumber')} />
              </div>
            </FormSection>
          )}

          <FormSection title="Account" description="Managed by your administrator. Ask them if any of these need to change.">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ReadOnlyField label="Email" value={profile.email} />
              <ReadOnlyField label="Role" value={profile.role?.roleName} />
              <ReadOnlyField label="Department" value={profile.department} />
              <ReadOnlyField label="Employee ID" value={profile.employeeId} />
            </div>
          </FormSection>
        </CardContent>

        <CardFooter className="justify-between gap-3 flex-wrap pt-4">
          <p className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
            {isDirty ? 'You have unsaved changes.' : 'All changes saved.'}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" leftIcon={RotateCcw} isDisabled={!isDirty || isSubmitting} onClick={() => reset(defaults)}>
              Discard
            </Button>
            <Button type="submit" leftIcon={Save} isLoading={isSubmitting} isDisabled={!isDirty}>
              Save changes
            </Button>
          </div>
        </CardFooter>
      </Card>
    </form>
  );
};

export default EditProfileTab;
