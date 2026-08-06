import React from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, Trash2 } from 'lucide-react';
import Button from './Button';

export interface ConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'warning' | 'danger' | 'info' | 'success';
  isLoading?: boolean;
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'warning',
  isLoading = false,
}) => {
  if (!open) return null;

  const getIcon = () => {
    switch (type) {
      case 'danger':
        return <Trash2 className="h-5 w-5 text-red-600" />;
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'info':
        return <Info className="h-5 w-5 text-brand-600" />;
      case 'warning':
      default:
        return <AlertTriangle className="h-5 w-5 text-amber-600" />;
    }
  };

  const getIconSurfaceClassName = () => {
    switch (type) {
      case 'danger':
        return 'bg-red-50 text-red-600 ring-1 ring-red-100';
      case 'success':
        return 'bg-green-50 text-green-600 ring-1 ring-green-100';
      case 'info':
        return 'bg-brand-50 text-brand-600 ring-1 ring-brand-100';
      case 'warning':
      default:
        return 'bg-amber-50 text-amber-600 ring-1 ring-amber-100';
    }
  };

  const getConfirmButtonVariant = () => {
    switch (type) {
      case 'danger':
        return 'danger';
      case 'success':
        return 'primary';
      case 'info':
        return 'primary';
      case 'warning':
      default:
        return 'primary';
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999]">
      <button
        type="button"
        aria-label="Close confirmation dialog"
        className="absolute inset-0 bg-neutral-950/45 backdrop-blur-md"
        onClick={isLoading ? undefined : onClose}
      />
      <div className="relative flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-neutral-200 bg-white dark:bg-neutral-900 dark:border-neutral-800 shadow-[0_28px_90px_rgba(15,23,42,0.2)]">
          <div className="p-5">
            <div className="flex items-start gap-3">
              <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${getIconSurfaceClassName()}`}>
                {getIcon()}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-[18px] font-semibold text-neutral-900 dark:text-neutral-200">
                  {title}
                </h3>
                <p className="mt-1 text-[14px] leading-6 text-neutral-600">
                  {message}
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2"
              >
                {cancelText}
              </Button>
              <Button
                variant={getConfirmButtonVariant()}
                onClick={onConfirm}
                disabled={isLoading}
                loading={isLoading}
                className="px-4 py-2"
              >
                {confirmText}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default ConfirmationDialog;
