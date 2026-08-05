import React from 'react';

export interface HighlightTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  children?: React.ReactNode;
  as?: 'span';
  className?: string;
}

export const HighlightText: React.FC<HighlightTextProps> = ({
  children,
  as: Component = 'span',
  className = '',
  ...props
}) => {
  return (
    <Component
      className={`inline-block px-1.5 py-0.5 rounded-md -rotate-1 bg-[var(--color-highlight-marker)]/85 text-[var(--color-highlight-marker-text)] ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
};
