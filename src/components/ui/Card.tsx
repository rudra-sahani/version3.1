import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'glass' | 'bordered';
  interactive?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  variant = 'default',
  interactive = false,
  ...props
}) => {
  const variantStyles = {
    default: 'bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] shadow-md backdrop-blur-sm',
    elevated: 'bg-[var(--color-bg-elevated)] border border-[var(--color-border-strong)] shadow-lg backdrop-blur-sm',
    glass: 'glass-level-2 shadow-xl',
    bordered: 'bg-[var(--color-bg-surface)] border border-[var(--color-border-accent)] shadow-sm backdrop-blur-sm'
  };

  const interactiveStyles = interactive
    ? 'cursor-pointer hover:border-[var(--color-border-hover)] hover:shadow-glow-cyan transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]'
    : '';

  return (
    <div
      className={`rounded-xl p-5 ${variantStyles[variant]} ${interactiveStyles} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`mb-4 flex flex-col space-y-1.5 ${className}`} {...props}>
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <h3 className={`font-display text-base font-bold text-[var(--color-text-primary)] tracking-tight ${className}`} {...props}>
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <p className={`text-xs text-[var(--color-text-muted)] font-normal leading-relaxed ${className}`} {...props}>
    {children}
  </p>
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`space-y-3 ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`mt-4 pt-3 border-t border-[var(--color-border-subtle)] flex items-center justify-between ${className}`} {...props}>
    {children}
  </div>
);

