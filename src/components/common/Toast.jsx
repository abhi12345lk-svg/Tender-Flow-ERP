import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

const ACCENTS = {
  success: 'border-l-[#15573B]',
  error: 'border-l-[#A61B1B]',
  info: 'border-l-cobalt-700',
  warning: 'border-l-[#B45309]',
};

const ICON_STYLES = {
  success: 'text-[#15573B]',
  error: 'text-[#A61B1B]',
  info: 'text-cobalt-700',
  warning: 'text-[#B45309]',
};

export default function ToastContainer({ toasts = [], onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-32px)] pointer-events-none">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.type] || Info;
        const accent = ACCENTS[toast.type] || ACCENTS.info;
        const iconStyle = ICON_STYLES[toast.type] || ICON_STYLES.info;

        return (
          <div
            key={toast.id}
            className={`animate-toast-enter pointer-events-auto flex items-start gap-3 p-3.5 rounded-lg bg-surface border border-hairline border-l-[3px] shadow-elevated ${accent}`}
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconStyle}`} />
            <div className="flex-1 text-xs min-w-0">
              {toast.title && <div className="font-semibold text-ink leading-snug">{toast.title}</div>}
              <div className="text-ink-secondary mt-0.5 leading-relaxed">{toast.message}</div>
            </div>
            {onDismiss && (
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="p-1 rounded text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
