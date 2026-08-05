import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: SelectOption[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(({
  label,
  error,
  helperText,
  options,
  className = '',
  id,
  ...props
}, ref) => {
  const selectId = id || (label ? `select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold text-[var(--color-text-secondary)] font-display">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          ref={ref}
          className={`w-full bg-[var(--color-bg-surface)] border rounded-xl pl-3.5 pr-9 py-2.5 text-xs text-[var(--color-text-primary)] font-sans focus:outline-none focus:border-[var(--color-interactive-primary)] focus:ring-2 focus:ring-[var(--color-interactive-primary)]/30 transition-all duration-200 appearance-none cursor-pointer ${
            error
              ? 'border-rose-500/80 ring-2 ring-rose-500/30'
              : 'border-[var(--color-border-strong)] hover:border-[var(--color-border-hover)]'
          } ${className}`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled} className="bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] py-1">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="w-4 h-4 text-[var(--color-text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-transform" />
      </div>
      {error ? (
        <p className="text-[11px] text-rose-400 font-medium flex items-center gap-1">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-[var(--color-text-muted)] font-normal leading-relaxed">{helperText}</p>
      ) : null}
    </div>
  );
});

Select.displayName = 'Select';

