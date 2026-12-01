import React, { useId } from 'react';

export default function Input({
  label,
  id,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  error,
  helperText,
  icon: Icon,
  disabled = false,
  readOnly = false,
  className = '',
  prefix,
  suffix,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || (name ? `${name}-${generatedId}` : generatedId);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-ink-secondary mb-1.5"
        >
          {label}
          {required && <span className="text-[#A61B1B] ml-1">*</span>}
        </label>
      )}

      <div className="relative rounded-md">
        {Icon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
            <Icon className="h-3.5 w-3.5" />
          </div>
        )}

        {prefix && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted text-xs font-mono">
            {prefix}
          </div>
        )}

        <input
          id={inputId}
          name={name}
          type={type}
          value={value ?? ''}
          onChange={onChange}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder}
          required={required}
          className={`block w-full rounded-md border text-[13px] transition-colors duration-150 min-h-[38px] sm:min-h-[36px] py-1.5 ${
            Icon ? 'pl-9' : prefix ? 'pl-8' : 'pl-3'
          } ${suffix ? 'pr-8' : 'pr-3'} ${
            error
              ? 'border-[#D98282] text-[#7D1414] placeholder-[#C47C7C] focus:border-[#A61B1B] focus:ring-1 focus:ring-[#A61B1B] bg-[#FDF7F7]'
              : 'border-hairline-strong text-ink placeholder:text-ink-faint hover:border-[#BEB9AE] focus:border-cobalt-700 focus:ring-1 focus:ring-cobalt-700 bg-surface'
          } ${disabled ? 'bg-surface-subtle text-ink-muted cursor-not-allowed border-hairline' : ''} ${
            readOnly ? 'bg-surface-subtle cursor-default' : ''
          }`}
          {...props}
        />

        {suffix && (
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-ink-muted text-xs font-mono">
            {suffix}
          </div>
        )}
      </div>

      {error ? (
        <p className="mt-1 text-[11.5px] text-[#A61B1B] font-medium">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-[11.5px] text-ink-muted">{helperText}</p>
      ) : null}
    </div>
  );
}
