import React from 'react';
import { AlertTriangle, AlertCircle, Info, ShieldAlert } from 'lucide-react';
import { Severity } from '../../../shared/types/common.js';

interface SeverityBadgeProps {
  severity: Severity;
  className?: string;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({ severity, className = '' }) => {
  switch (severity) {
    case 'critical':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/40 shadow-sm ${className}`}>
          <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          <span>CRITICAL BIAS</span>
        </span>
      );
    case 'high':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/40 shadow-sm ${className}`}>
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>HIGH SEVERITY</span>
        </span>
      );
    case 'medium':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 border border-yellow-500/35 shadow-sm ${className}`}>
          <AlertCircle className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
          <span>MEDIUM RISK</span>
        </span>
      );
    case 'low':
    default:
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold uppercase tracking-wider bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)] ${className}`}>
          <Info className="w-3.5 h-3.5 text-[var(--color-text-muted)] shrink-0" />
          <span>LOW SEVERITY</span>
        </span>
      );
  }
};

