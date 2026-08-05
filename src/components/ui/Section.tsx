import React from 'react';

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  /** @deprecated Unused prop retained for backward compatibility. Note: Formerly passed variant="light" in landing components (e.g. LandingProblemSection, LandingRoleTabs, LandingModules, LandingTrust). */
  variant?: 'dark' | 'light';
  children?: React.ReactNode;
  className?: string;
  id?: string;
}

export const Section: React.FC<SectionProps> = ({
  variant, // Unused: theme is now controlled globally via data-theme on documentElement
  children,
  className = '',
  id,
  ...props
}) => {
  return (
    <section
      id={id}
      className={`w-full py-24 md:py-32 bg-[var(--color-bg-app)] text-[var(--color-text-primary)] ${className}`}
      {...props}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        {children}
      </div>
    </section>
  );
};
