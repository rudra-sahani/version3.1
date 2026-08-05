import React from 'react';

export interface EyebrowProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  tone?: 'cyan' | 'pink' | 'mint';
  surface?: 'dark' | 'light';
  className?: string;
}

export const Eyebrow: React.FC<EyebrowProps> = ({
  children,
  tone = 'cyan',
  surface = 'dark',
  className = '',
  ...props
}) => {
  const toneStyles = {
    dark: {
      cyan: 'bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] border-[var(--color-brand-primary)]/30',
      pink: 'bg-[var(--color-brand-highlight)]/10 text-[var(--color-brand-highlight)] border-[var(--color-brand-highlight)]/30',
      mint: 'bg-[var(--color-brand-secondary)]/10 text-[var(--color-brand-secondary)] border-[var(--color-brand-secondary)]/30',
    },
    light: {
      cyan: 'bg-[#088296]/10 text-[#088296] border-[#088296]/30',
      pink: 'bg-[#d93856]/10 text-[#d93856] border-[#d93856]/30',
      mint: 'bg-[#057a55]/10 text-[#057a55] border-[#057a55]/30',
    },
  };

  return (
    <div
      className={`inline-flex items-center gap-2 text-xs tracking-wide uppercase rounded-full px-3 py-1 border font-mono font-semibold ${toneStyles[surface][tone]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
