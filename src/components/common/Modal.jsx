import React, { useEffect } from 'react';
import { X } from 'lucide-react';

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  '2xl': 'max-w-5xl',
  full: 'max-w-7xl',
};

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  preventBackdropClose = false,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !preventBackdropClose) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, preventBackdropClose]);

  if (!isOpen) return null;

  const sizeClass = SIZES[size] || SIZES.md;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/45 transition-opacity duration-150"
        onClick={() => !preventBackdropClose && onClose()}
        aria-hidden="true"
      />

      {/* Dialog Container */}
      <div className="flex min-h-full items-center justify-center p-3 sm:p-5 text-center">
        <div
          className={`animate-modal-enter relative w-full ${sizeClass} overflow-hidden rounded-lg bg-surface text-left align-middle shadow-modal border border-hairline flex flex-col max-h-[94vh] sm:max-h-[90vh]`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-hairline px-5 py-4 bg-surface shrink-0">
            <div className="pr-4">
              <h3 className="text-[15px] font-semibold tracking-tight text-ink leading-snug">{title}</h3>
              {subtitle && <p className="mt-0.5 text-xs text-ink-muted line-clamp-2">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink transition-colors shrink-0"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="overflow-y-auto px-5 py-4 sm:py-5 flex-1 text-[13px] text-ink-secondary">
            {children}
          </div>

          {/* Footer */}
          {footer && (
            <div className="border-t border-hairline bg-surface-subtle/60 px-5 py-3.5 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 shrink-0">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
