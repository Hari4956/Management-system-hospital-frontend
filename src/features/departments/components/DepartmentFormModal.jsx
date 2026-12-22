import React, { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';

const NAME_MAX = 60;
const DESCRIPTION_MAX = 200;

const cleanName = (v) => String(v || '').trim().replace(/\s+/g, ' ');

/**
 * Add or edit a department. `existingNames` (lowercase) catches duplicates before the server does.
 */
export const DepartmentFormModal = ({ isOpen, onClose, onSubmit, initialData = null, existingNames = [], isLoading = false }) => {
  const isEditing = !!initialData;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Active');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName(initialData?.name || '');
    setDescription(initialData?.description || '');
    setStatus(initialData?.status || 'Active');
    setError('');
  }, [isOpen, initialData]);

  const trimmed = cleanName(name);
  const renamed = isEditing && trimmed && trimmed !== initialData.name;
  const staffCount = initialData?.userCount || 0;
  const appointmentCount = initialData?.appointmentCount || 0;

  const submit = async (e) => {
    e?.preventDefault();
    if (!trimmed) return setError('Department name is required');
    if (trimmed.length > NAME_MAX) return setError(`Department name must be at most ${NAME_MAX} characters`);
    const key = trimmed.toLowerCase();
    const ownKey = (initialData?.name || '').toLowerCase();
    if (key !== ownKey && existingNames.includes(key)) return setError(`A department named "${trimmed}" already exists`);
    setError('');
    await onSubmit({ name: trimmed, description: description.trim(), status });
  };

  return (
    <Modal
      icon={Building2}
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Department - ${initialData.name}` : 'Add Department'}
      subtitle={isEditing ? 'Changes apply to every staff member in this department' : 'New departments can be assigned to staff right away'}
      maxWidth="max-w-lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isLoading}>
            Cancel
          </Button>
          <Button size="sm" onClick={submit} isLoading={isLoading}>
            {isEditing ? 'Save Changes' : 'Add Department'}
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={submit}>
        <Input
          label="Department Name"
          placeholder="e.g. Dermatology"
          value={name}
          maxLength={NAME_MAX}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError('');
          }}
          error={error}
          autoFocus
        />
        {renamed && (staffCount > 0 || appointmentCount > 0) && (
          <p className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
            Renaming also updates {staffCount} staff member(s) and {appointmentCount} appointment(s) from &ldquo;{initialData.name}&rdquo; to &ldquo;{trimmed}&rdquo;.
          </p>
        )}
        <Textarea
          label="Description (optional)"
          placeholder="What this department does, location, extension…"
          rows={2}
          maxLength={DESCRIPTION_MAX}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          placeholder=""
          options={[
            { value: 'Active', label: 'Active (can be assigned to staff)' },
            { value: 'Inactive', label: 'Inactive (hidden for new staff)' },
          ]}
          helperText={
            isEditing && status === 'Inactive' && staffCount > 0
              ? `${staffCount} staff member(s) stay in this department until you move them.`
              : undefined
          }
        />
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  );
};

export default DepartmentFormModal;
