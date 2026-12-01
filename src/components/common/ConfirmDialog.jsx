import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message = 'This action cannot be undone. Are you sure you want to proceed?',
  confirmText = 'Delete',
  cancelText = 'Cancel',
  variant = 'danger',
  loading = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading} className="w-full sm:w-auto">
            {cancelText}
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
            className="w-full sm:w-auto"
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`shrink-0 rounded-md p-2 border ${
            variant === 'danger'
              ? 'bg-[#FDF0F0] text-[#A61B1B] border-[#EEC6C6]'
              : 'bg-[#FCF6E8] text-[#804E0D] border-[#EBDAAD]'
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
        </div>
        <div>
          <p className="text-[13px] text-ink-secondary leading-relaxed">{message}</p>
        </div>
      </div>
    </Modal>
  );
}
