import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'cyan' | 'mint' | 'pink' | 'neutral' | 'success' | 'warning' | 'error' | 'outline';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  className = '',
  variant = 'cyan',
  size = 'sm',
  ...props
}) => {
  const variantStyles = {
    cyan: 'bg-[#51E2F5]/12 text-[#51E2F5] border border-[#51E2F5]/35 shadow-sm shadow-[#51E2F5]/10',
    mint: 'bg-[#9DF9EF]/12 text-[#9DF9EF] border border-[#9DF9EF]/35 shadow-sm shadow-[#9DF9EF]/10',
    pink: 'bg-[#FFA8BE]/12 text-[#FFA8BE] border border-[#FFA8BE]/35 shadow-sm shadow-[#FFA8BE]/10',
    neutral: 'bg-[#A28089]/15 text-[#E2D8DA] border border-[#A28089]/30',
    success: 'bg-emerald-500/12 text-emerald-300 border border-emerald-500/35 shadow-sm shadow-emerald-500/10',
    warning: 'bg-amber-500/12 text-amber-300 border border-amber-500/35 shadow-sm shadow-amber-500/10',
    error: 'bg-rose-500/12 text-rose-300 border border-rose-500/35 shadow-sm shadow-rose-500/10',
    outline: 'bg-transparent text-slate-300 border border-[#A28089]/40'
  };

  const sizeStyles = {
    sm: 'text-[10px] px-2.5 py-0.5 rounded-full font-mono font-semibold tracking-wider',
    md: 'text-xs px-3 py-1 rounded-full font-mono font-bold tracking-wider'
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 uppercase whitespace-nowrap transition-all duration-150 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};

