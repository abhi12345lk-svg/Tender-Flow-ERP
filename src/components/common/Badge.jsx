import React from 'react';

const VARIANT_MAP = {
  active: 'bg-[#ECF6F0] text-[#15573B] border-[#C5E2D1]',
  executed: 'bg-[#ECF6F0] text-[#15573B] border-[#C5E2D1]',
  completed: 'bg-[#ECF6F0] text-[#15573B] border-[#C5E2D1]',
  passed: 'bg-[#ECF6F0] text-[#15573B] border-[#C5E2D1]',
  success: 'bg-[#ECF6F0] text-[#15573B] border-[#C5E2D1]',
  released: 'bg-[#ECF6F0] text-[#15573B] border-[#C5E2D1]',
  'verified & retained': 'bg-cobalt-50 text-cobalt-700 border-cobalt-200',
  issued: 'bg-cobalt-50 text-cobalt-700 border-cobalt-200',
  'in progress': 'bg-cobalt-50 text-cobalt-700 border-cobalt-200',
  submitted: 'bg-slate-100 text-slate-700 border-slate-200',
  draft: 'bg-amber-50 text-amber-800 border-amber-200',
  'under review': 'bg-amber-50 text-amber-800 border-amber-200',
  'under scrutiny': 'bg-amber-50 text-amber-800 border-amber-200',
  'pending bank confirmation': 'bg-amber-50 text-amber-800 border-amber-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  upcoming: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  terminated: 'bg-rose-50 text-rose-800 border-rose-200',
  forfeited: 'bg-rose-50 text-rose-800 border-rose-200',
  danger: 'bg-rose-50 text-rose-800 border-rose-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  secondary: 'bg-slate-100 text-slate-600 border-slate-200',
  default: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function Badge({ children, variant, size = 'md', className = '' }) {
  const normalizedVariant = (variant || children || '').toString().toLowerCase().trim();
  const matchedStyle = VARIANT_MAP[normalizedVariant] || VARIANT_MAP.default;

  const sizeClasses =
    size === 'sm' ? 'text-[10.5px] px-1.5 py-0.5' : 'text-[11px] px-2 py-0.5';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium border rounded leading-tight whitespace-nowrap ${sizeClasses} ${matchedStyle} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-75 shrink-0" />
      <span>{children}</span>
    </span>
  );
}
