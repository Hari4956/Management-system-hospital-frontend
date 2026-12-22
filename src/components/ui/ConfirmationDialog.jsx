import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

/**
 * Compact centred confirm box. For dangerous actions the Cancel button gets focus,
 * so pressing Enter by reflex never deletes anything.
 */
export const ConfirmationDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed with this action? This cannot be undone.',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDanger = false,
  isLoading = false,
  icon,
}) => {
  const Icon = icon || (isDanger ? Trash2 : AlertTriangle);

  return (
    <Modal
      isOpen={isOpen}
      onClose={isLoading ? () => {} : onClose}
      maxWidth="sm:max-w-md"
      hideHeader
      allowMaximize={false}
      confirmDiscard={false}
      bodyClassName="!pt-6 sm:!pt-7"
      footer={
        <>
          <Button
            variant="outline"
            onClick={onClose}
            isDisabled={isLoading}
            data-autofocus={isDanger ? true : undefined}
            className="sm:flex-1"
          >
            {cancelLabel}
          </Button>
          <Button
            variant={isDanger ? 'danger' : 'primary'}
            onClick={onConfirm}
            isLoading={isLoading}
            data-autofocus={isDanger ? undefined : true}
            className="sm:flex-1"
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center ring-8 ${
            isDanger
              ? 'bg-rose-100 text-rose-600 ring-rose-50 dark:bg-rose-950/70 dark:text-rose-300 dark:ring-rose-950/30'
              : 'bg-amber-100 text-amber-600 ring-amber-50 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-950/30'
          }`}
          aria-hidden="true"
        >
          <Icon className="w-6 h-6" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h3>
        <div className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-sm">{message}</div>
      </div>
    </Modal>
  );
};

export default ConfirmationDialog;
