import React from 'react';
import { Loader2, Sparkles } from 'lucide-react';

export interface LoadingStateProps {
  label?: string;
  description?: string;
  fullPage?: boolean;
  inline?: boolean;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  label = 'Loading VeriReview Engine...',
  description = 'Fetching 360° review evidence nodes and compliance benchmarks',
  fullPage = false,
  inline = false
}) => {
  if (inline) {
    return (
      <div className="inline-flex items-center gap-2 py-2 px-3 text-xs text-[var(--color-text-primary)] font-medium bg-[var(--color-bg-card)] rounded-lg border border-[var(--color-border-accent)]">
        <Loader2 className="w-4 h-4 text-[var(--color-interactive-primary)] animate-spin shrink-0" />
        <span>{label}</span>
      </div>
    );
  }

  const content = (
    <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
      <div className="w-12 h-12 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-accent)] flex items-center justify-center text-[var(--color-interactive-primary)] shadow-glow-cyan relative">
        <Sparkles className="w-6 h-6 text-[var(--color-interactive-primary)] animate-pulse" />
        <Loader2 className="w-10 h-10 text-[var(--color-interactive-primary)]/40 animate-spin absolute" />
      </div>
      <div>
        <h4 className="text-sm font-bold text-[var(--color-text-primary)] font-display tracking-tight">{label}</h4>
        {description && <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 leading-relaxed">{description}</p>}
      </div>
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        {content}
      </div>
    );
  }

  return (
    <div className="glass-level-2 border border-[var(--color-border-subtle)] rounded-xl p-6 shadow-md backdrop-blur-sm">
      {content}
    </div>
  );
};

