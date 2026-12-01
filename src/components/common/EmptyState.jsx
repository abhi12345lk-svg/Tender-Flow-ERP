import React from 'react';
import { FileQuestion } from 'lucide-react';
import Button from './Button';

export default function EmptyState({
  icon: Icon = FileQuestion,
  title = 'No records found',
  description = 'No matching data is available for the current filter or criteria.',
  actionLabel,
  onAction,
  actionIcon,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center py-10 px-6 text-center rounded-md border border-dashed border-hairline-strong bg-surface-subtle/40 ${className}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-surface text-ink-muted mb-3">
        <Icon className="h-5 w-5 stroke-[1.6]" />
      </div>
      <h3 className="text-[13.5px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 text-xs text-ink-muted max-w-sm leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-4">
          <Button size="sm" icon={actionIcon} onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
