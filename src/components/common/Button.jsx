import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-cobalt-600 hover:bg-cobalt-700 active:bg-cobalt-800 text-white border border-cobalt-600 shadow-hairline focus-visible:ring-cobalt-600',
  secondary:
    'bg-surface hover:bg-surface-hover active:bg-surface-subtle text-ink border border-hairline-strong hover:border-slate-400 shadow-hairline focus-visible:ring-cobalt-600',
  navy:
    'bg-navy-900 hover:bg-navy-800 active:bg-navy-950 text-white border border-navy-900 shadow-hairline focus-visible:ring-navy-900',
  outline:
    'bg-transparent hover:bg-cobalt-50 active:bg-cobalt-100/70 text-cobalt-700 border border-cobalt-200 hover:border-cobalt-300 focus-visible:ring-cobalt-600',
  danger:
    'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white border border-rose-600 shadow-hairline focus-visible:ring-rose-600',
  ghost:
    'bg-transparent hover:bg-surface-hover text-ink-secondary hover:text-ink border border-transparent focus-visible:ring-hairline-strong',
};

const SIZES = {
  sm: 'px-2.5 py-1.5 text-xs font-medium rounded-md gap-1.5',
  md: 'px-3.5 py-2 text-[13px] font-medium rounded-md gap-1.5',
  lg: 'px-4 py-2.5 text-sm font-medium rounded-md gap-2',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  type = 'button',
  onClick,
  className = '',
  title,
  ...props
}) {
  const variantClass = VARIANTS[variant] || VARIANTS.primary;
  const sizeClass = SIZES[size] || SIZES.md;
  const isDisabled = disabled || loading;

  const renderIcon = () => {
    if (!Icon) return null;
    if (React.isValidElement(Icon)) {
      return Icon;
    }
    return <Icon className="w-3.5 h-3.5 shrink-0 stroke-[1.85]" />;
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      title={title}
      className={`inline-flex items-center justify-center transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 select-none whitespace-nowrap ${
        isDisabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
      } ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-current shrink-0" />
      ) : (
        iconPosition === 'left' && renderIcon()
      )}
      <span>{children}</span>
      {!loading && iconPosition === 'right' && renderIcon()}
    </button>
  );
}
