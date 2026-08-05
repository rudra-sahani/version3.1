import React from 'react';

export interface ProgressBarProps {
  value: number; // 0 to 100
  max?: number;
  label?: string;
  showPercentage?: boolean;
  variant?: 'cyan' | 'emerald' | 'amber' | 'rose';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  label,
  showPercentage = true,
  variant = 'cyan',
  size = 'md',
  className = ''
}) => {
  const percentage = Math.min(100, Math.max(0, Math.round((value / max) * 100)));

  const variantFills = {
    cyan: 'bg-gradient-to-r from-[#51E2F5] to-[#38D6EB] shadow-[#51E2F5]/40',
    emerald: 'bg-gradient-to-r from-emerald-500 to-emerald-400 shadow-emerald-500/40',
    amber: 'bg-gradient-to-r from-amber-500 to-amber-400 shadow-amber-500/40',
    rose: 'bg-gradient-to-r from-rose-500 to-rose-400 shadow-rose-500/40'
  };

  const heights = {
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-3.5'
  };

  return (
    <div className={`w-full space-y-1.5 ${className}`}>
      {(label || showPercentage) && (
        <div className="flex items-center justify-between text-xs font-semibold text-slate-300 font-display">
          {label && <span>{label}</span>}
          {showPercentage && <span className="font-mono text-[#51E2F5]">{percentage}%</span>}
        </div>
      )}
      <div className={`w-full bg-[#182842]/90 border border-[#A28089]/20 rounded-full overflow-hidden p-0.5 shadow-inner ${heights[size]}`}>
        <div
          className={`h-full rounded-full transition-all duration-300 shadow-sm ${variantFills[variant]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
