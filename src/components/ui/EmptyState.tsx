import React from 'react';
import { LucideIcon, Sparkles } from 'lucide-react';
import { Button } from './Button.tsx';

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  primaryAction?: {
    label: string;
    onClick: () => void;
    icon?: LucideIcon;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
    icon?: LucideIcon;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: IconComponent = Sparkles,
  title,
  description,
  primaryAction,
  secondaryAction,
  className = ''
}) => {
  return (
    <div className={`glass-level-2 p-10 text-center flex flex-col items-center justify-center space-y-4 max-w-xl mx-auto my-6 rounded-2xl border border-[var(--color-border-accent)] shadow-xl ${className}`}>
      {/* Visual Icon Container */}
      <div className="w-14 h-14 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-accent)] flex items-center justify-center text-[var(--color-interactive-primary)] shadow-glow-cyan relative">
        <IconComponent className="w-7 h-7 text-[var(--color-interactive-primary)]" />
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-[var(--color-interactive-primary)]/40 rounded-full animate-ping" />
      </div>

      {/* Copy */}
      <div className="space-y-1.5 max-w-md">
        <h3 className="text-base font-bold text-[var(--color-text-primary)] font-display tracking-tight">{title}</h3>
        <p className="text-xs text-[var(--color-text-secondary)] font-normal leading-relaxed">{description}</p>
      </div>

      {/* Action Buttons */}
      {(primaryAction || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {primaryAction && (
            <Button
              variant="primary"
              size="sm"
              onClick={primaryAction.onClick}
              leftIcon={primaryAction.icon ? <primaryAction.icon className="w-4 h-4" /> : undefined}
            >
              {primaryAction.label}
            </Button>
          )}

          {secondaryAction && (
            <Button
              variant="secondary"
              size="sm"
              onClick={secondaryAction.onClick}
              leftIcon={secondaryAction.icon ? <secondaryAction.icon className="w-4 h-4" /> : undefined}
            >
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

