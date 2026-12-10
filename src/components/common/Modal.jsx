import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, X } from 'lucide-react';

const CONTENT_WIDTHS = {
  sm: 'max-w-2xl',
  md: 'max-w-3xl',
  lg: 'max-w-4xl',
  xl: 'max-w-5xl',
  '2xl': 'max-w-6xl',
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

  const widthClass = CONTENT_WIDTHS[size] || CONTENT_WIDTHS.md;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex flex-col bg-canvas text-ink"
      role="dialog"
      aria-modal="true"
    >
      {/* Full-Screen Top Bar */}
      <header className="sticky top-0 z-10 border-b border-hairline bg-surface px-4 sm:px-6 lg:px-8 py-3.5 shrink-0">
        <div className={`mx-auto w-full ${widthClass} flex items-center justify-between gap-3`}>
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-md border border-hairline-strong bg-surface p-2 text-ink-secondary hover:bg-surface-subtle hover:text-ink transition-colors shrink-0"
              aria-label="Back"
              title="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-semibold tracking-tight text-ink leading-snug truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="mt-0.5 text-xs text-ink-muted truncate">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-ink-muted hover:bg-surface-subtle hover:text-ink transition-colors shrink-0"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Full-Screen Scrollable Body */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        <div className={`mx-auto w-full ${widthClass} bg-surface rounded-lg border border-hairline shadow-card p-4 sm:p-6 text-[13px] text-ink-secondary`}>
          {children}
        </div>
      </main>

      {/* Sticky Bottom Action Bar */}
      {footer && (
        <footer className="border-t border-hairline bg-surface px-4 sm:px-6 lg:px-8 py-3.5 shrink-0">
          <div className={`mx-auto w-full ${widthClass} flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5`}>
            {footer}
          </div>
        </footer>
      )}
    </div>,
    document.body
  );
}
