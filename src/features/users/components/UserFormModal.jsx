import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { UserPlus, UserCog } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { passwordProblemMessage, PASSWORD_RULES_TEXT } from '@/utils/passwordPolicy';


const createUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Valid phone number is required'),
  password: z.string().superRefine((v, ctx) => {
    const problem = passwordProblemMessage(v);
    if (problem) ctx.addIssue({ code: 'custom', message: problem });
  }),
  confirmPassword: z.string(),
  roleId: z.string().min(1, 'Please select a role'),
  department: z.string().min(1, 'Please select a department'),
  status: z.enum(['Active', 'Inactive']),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const updateUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z.string().min(10, 'Valid phone number is required'),
  roleId: z.string().min(1, 'Please select a role'),
  department: z.string().min(1, 'Please select a department'),
  status: z.enum(['Active', 'Inactive']),
});

const deptKey = (name) => String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();

/** The stored spelling of a department, matched case-insensitively against the managed list. */
const canonicalDepartment = (value, departments) => {
  const found = departments.find((d) => deptKey(d.name) === deptKey(value));
  return found ? found.name : value || '';
};

export const UserFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  roles = [],
  departments = [],
  isLoading = false,
}) => {
  const isEditing = !!initialData;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isEditing ? updateUserSchema : createUserSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      roleId: '',
      department: '',
      status: 'Active',
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        password: '',
        confirmPassword: '',
        roleId: initialData.roleId ? (typeof initialData.roleId === 'object' ? initialData.roleId._id : initialData.roleId) : '',
        department: canonicalDepartment(initialData.department, departments),
        status: initialData.status || 'Active',
      });
    } else {
      reset({
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
        roleId: roles.length > 0 ? roles[0]._id : '',
        department: '',
        status: 'Active',
      });
    }
  }, [initialData, isOpen, reset, roles, departments]);

  const handleFormSubmit = async (data) => {
    await onSubmit(data);
  };

  const roleOptions = roles.map((r) => ({
    value: r._id,
    label: `${r.roleName} - ${r.description}`,
  }));

  // Active departments only; an existing user keeps their current one even if it was deactivated.
  const departmentOptions = departments.filter((d) => d.status === 'Active').map((d) => ({ value: d.name, label: d.name }));
  const currentDept = isEditing ? canonicalDepartment(initialData.department, departments) : '';
  if (currentDept && !departmentOptions.some((o) => deptKey(o.value) === deptKey(currentDept))) {
    const known = departments.some((d) => deptKey(d.name) === deptKey(currentDept));
    departmentOptions.unshift({ value: currentDept, label: `${currentDept} (${known ? 'inactive' : 'not in list'})` });
  }

  return (
    <Modal
      icon={isEditing ? UserCog : UserPlus}
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit User - ${initialData.name}` : 'Create New System User'}
      subtitle={isEditing ? `Employee ID: ${initialData.employeeId}` : 'Auto-assigns employee ID and credentials'}
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isLoading}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit(handleFormSubmit)} isLoading={isLoading}>
            {isEditing ? 'Save Changes' : 'Create User Account'}
          </Button>
        </>
      }
    >
      <form className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Full Name"
            placeholder="e.g. Dr. Rajesh Khanna"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="rajesh@hospital.com"
            disabled={isEditing}
            helperText={isEditing ? 'Email cannot be changed after registration' : ''}
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Phone Number"
            placeholder="9876543210"
            error={errors.phone?.message}
            {...register('phone')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            label="Assigned System Role"
            options={roleOptions}
            error={errors.roleId?.message}
            {...register('roleId')}
          />

          <Select
            label="Hospital Department"
            options={departmentOptions}
            placeholder="Select department..."
            helperText={departments.length === 0 ? 'No departments yet. Add them under Departments.' : undefined}
            error={errors.department?.message}
            {...register('department')}
          />

          <Select
            label="Account Status"
            options={[
              { value: 'Active', label: 'Active (Can Log In)' },
              { value: 'Inactive', label: 'Inactive (Blocked)' },
            ]}
            error={errors.status?.message}
            {...register('status')}
          />
        </div>

        {!isEditing && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              helperText={PASSWORD_RULES_TEXT}
              {...register('password')}
            />

            <Input
              label="Confirm Password"
              type="password"
              placeholder="••••••••"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />
          </div>
        )}
      </form>
    </Modal>
  );
};

export default UserFormModal;
