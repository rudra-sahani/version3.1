import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  className = '',
  id,
  ...props
}, ref) => {
  const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[var(--color-text-secondary)] font-display">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <div className="absolute left-3.5 text-[var(--color-text-muted)] pointer-events-none flex items-center justify-center transition-colors">
            {leftIcon}
          </div>
        )}
        <input
          id={inputId}
          ref={ref}
          className={`w-full bg-[var(--color-bg-surface)] border rounded-xl py-2.5 text-xs text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] font-sans focus:outline-none focus:border-[var(--color-interactive-primary)] focus:ring-2 focus:ring-[var(--color-interactive-primary)]/30 transition-all duration-200 ${
            leftIcon ? 'pl-10' : 'pl-3.5'
          } ${rightIcon ? 'pr-10' : 'pr-3.5'} ${
            error
              ? 'border-rose-500/80 ring-2 ring-rose-500/30'
              : 'border-[var(--color-border-strong)] hover:border-[var(--color-border-hover)]'
          } ${className}`}
          {...props}
        />
        {rightIcon && (
          <div className="absolute right-3.5 text-[var(--color-text-muted)] pointer-events-none flex items-center justify-center transition-colors">
            {rightIcon}
          </div>
        )}
      </div>
      {error ? (
        <p className="text-[11px] text-rose-400 font-medium flex items-center gap-1">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-[var(--color-text-muted)] font-normal leading-relaxed">{helperText}</p>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';

