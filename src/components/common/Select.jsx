import React, { useId } from 'react';

export default function Select({
  label,
  id,
  name,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  required = false,
  error,
  helperText,
  disabled = false,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const selectId = id || (name ? `${name}-${generatedId}` : generatedId);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-medium text-ink-secondary mb-1.5"
        >
          {label}
          {required && <span className="text-[#A61B1B] ml-1">*</span>}
        </label>
      )}

      <div className="relative rounded-md">
        <select
          id={selectId}
          name={name}
          value={value ?? ''}
          onChange={onChange}
          disabled={disabled}
          required={required}
          className={`block w-full rounded-md border text-[13px] transition-colors duration-150 min-h-[38px] sm:min-h-[36px] py-1.5 pl-3 pr-8 bg-surface cursor-pointer ${
            error
              ? 'border-[#D98282] text-[#7D1414] focus:border-[#A61B1B] focus:ring-1 focus:ring-[#A61B1B] bg-[#FDF7F7]'
              : 'border-hairline-strong text-ink hover:border-[#BEB9AE] focus:border-cobalt-700 focus:ring-1 focus:ring-cobalt-700'
          } ${disabled ? 'bg-surface-subtle text-ink-muted cursor-not-allowed border-hairline' : ''}`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => {
            const optVal = typeof opt === 'object' ? opt.value : opt;
            const optLabel = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={optVal} value={optVal}>
                {optLabel}
              </option>
            );
          })}
        </select>
      </div>

      {error ? (
        <p className="mt-1 text-[11.5px] text-[#A61B1B] font-medium">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-[11.5px] text-ink-muted">{helperText}</p>
      ) : null}
    </div>
  );
}
