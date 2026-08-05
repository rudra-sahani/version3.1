import React from 'react';

export interface StatusIndicatorProps {
  status: 'online' | 'busy' | 'offline' | 'warning' | 'error' | 'active';
  pulse?: boolean;
  label?: string;
  className?: string;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  pulse = true,
  label,
  className = ''
}) => {
  const statusColors = {
    online: 'bg-emerald-400 shadow-emerald-400/50',
    active: 'bg-[#51E2F5] shadow-[#51E2F5]/50',
    busy: 'bg-purple-400 shadow-purple-400/50',
    warning: 'bg-amber-400 shadow-amber-400/50',
    error: 'bg-rose-500 shadow-rose-500/50',
    offline: 'bg-slate-500 shadow-slate-500/30'
  };

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <span className="relative flex h-2.5 w-2.5 items-center justify-center">
        {pulse && (status === 'online' || status === 'active' || status === 'error') && (
          <span
            className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${statusColors[status]}`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full shadow-sm ${statusColors[status]}`} />
      </span>
      {label && <span className="text-xs font-semibold text-[var(--color-text-primary)] font-display">{label}</span>}
    </div>
  );
};

