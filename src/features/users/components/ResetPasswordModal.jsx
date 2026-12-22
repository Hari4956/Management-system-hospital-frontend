import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { KeyRound } from 'lucide-react';
import { passwordProblemMessage } from '@/utils/passwordPolicy';


export const ResetPasswordModal = ({ isOpen, onClose, onConfirm, userData, isLoading = false }) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const problem = passwordProblemMessage(newPassword);
    if (problem) {
      setError(problem);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setError('');
    onConfirm(newPassword);
  };

  return (
    <Modal
      icon={KeyRound}
      tone="warning"
      isOpen={isOpen}
      onClose={onClose}
      title={`Reset Password - ${userData?.name}`}
      subtitle={`Employee ID: ${userData?.employeeId}`}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isLoading}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} isLoading={isLoading}>
            Update Password
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
          <KeyRound className="w-5 h-5 shrink-0 text-amber-600" />
          <span>This administrative action will encrypt and overwrite the target user's current password.</span>
        </div>

        <Input
          label="New Password"
          type="password"
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            setError('');
          }}
          placeholder="••••••••"
          required
        />

        <Input
          label="Confirm New Password"
          type="password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            setError('');
          }}
          placeholder="••••••••"
          error={error}
          required
        />
      </form>
    </Modal>
  );
};

export default ResetPasswordModal;
