import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'cyan';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  className = '',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  disabled,
  ...props
}) => {
  const variantClasses = {
    primary:
      'bg-gradient-to-r from-[var(--color-interactive-primary)] to-[var(--color-interactive-hover)] text-[var(--color-text-inverse)] hover:from-[var(--color-interactive-hover)] hover:to-[var(--color-interactive-active)] font-bold shadow-md shadow-[var(--color-interactive-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-interactive-primary)]/40 border border-[var(--color-brand-secondary)]/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]',
    secondary:
      'bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated-hover)] border border-[var(--color-border-strong)] hover:border-[var(--color-border-hover)] font-semibold shadow-sm hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]',
    ghost:
      'bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card)] font-medium hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]',
    danger:
      'bg-gradient-to-r from-rose-600 to-rose-700 text-white hover:from-rose-500 hover:to-rose-600 font-bold shadow-md shadow-rose-950/50 hover:shadow-rose-900/60 border border-rose-400/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]',
    outline:
      'bg-transparent text-[var(--color-text-primary)] border border-[var(--color-border-strong)] hover:border-[var(--color-interactive-primary)] hover:text-[var(--color-interactive-primary)] hover:bg-[var(--color-interactive-primary)]/5 font-semibold hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]',
    cyan:
      'bg-[var(--color-interactive-primary)]/10 text-[var(--color-interactive-primary)] border border-[var(--color-border-accent)] hover:bg-[var(--color-interactive-primary)]/20 hover:border-[var(--color-border-hover)] font-bold shadow-sm shadow-[var(--color-interactive-primary)]/10 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]'
  };

  const sizeClasses = {
    xs: 'px-2.5 py-1 text-[11px] rounded-md gap-1.5 min-h-[26px]',
    sm: 'px-3.5 py-1.5 text-xs rounded-lg gap-2 min-h-[32px]',
    md: 'px-4 py-2 text-xs rounded-xl gap-2 min-h-[38px]',
    lg: 'px-5 py-2.5 text-sm rounded-xl gap-2.5 min-h-[44px]'
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-display transition-all duration-200 focus-ring cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none disabled:transform-none ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0 text-current" />
      ) : (
        leftIcon && <span className="shrink-0 flex items-center justify-center">{leftIcon}</span>
      )}
      <span className="truncate">{children}</span>
      {!isLoading && rightIcon && <span className="shrink-0 flex items-center justify-center">{rightIcon}</span>}
    </button>
  );
};

