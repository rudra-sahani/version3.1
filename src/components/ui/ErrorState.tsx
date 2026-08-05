import React from 'react';
import { ShieldAlert, AlertTriangle, RefreshCw, LogOut, ArrowLeft, WifiOff, KeyRound, LucideIcon } from 'lucide-react';
import { Button } from './Button.tsx';

export type ErrorType = '403' | '404' | '500' | 'network' | 'session_expired' | 'permission_denied';

export interface ErrorStateProps {
  type?: ErrorType;
  title?: string;
  description?: string;
  onRetry?: () => void;
  onNavigateHome?: () => void;
  onLogout?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  type = '500',
  title,
  description,
  onRetry,
  onNavigateHome,
  onLogout
}) => {
  const errorConfigs: Record<ErrorType, {
    icon: LucideIcon;
    badgeText: string;
    defaultTitle: string;
    defaultDescription: string;
    badgeColor: string;
  }> = {
    '403': {
      icon: ShieldAlert,
      badgeText: 'HTTP 403 • FORBIDDEN',
      defaultTitle: 'Access Forbidden',
      defaultDescription: 'You do not have administrative clearance to view or execute actions on this resource.',
      badgeColor: 'bg-rose-500/15 text-rose-300 border-rose-500/35 shadow-sm shadow-rose-950/40'
    },
    'permission_denied': {
      icon: KeyRound,
      badgeText: 'RBAC POLICY RESTRICTION',
      defaultTitle: 'Permission Denied',
      defaultDescription: 'Your assigned role requires elevated permissions to access this specific module or data record.',
      badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/35 shadow-sm shadow-amber-950/40'
    },
    '404': {
      icon: AlertTriangle,
      badgeText: 'HTTP 404 • NOT FOUND',
      defaultTitle: 'Resource Not Found',
      defaultDescription: 'The requested review cycle, employee profile, or evidence node could not be located in the database.',
      badgeColor: 'bg-slate-500/15 text-slate-200 border-slate-500/35 shadow-sm'
    },
    '500': {
      icon: AlertTriangle,
      badgeText: 'HTTP 500 • SERVER ERROR',
      defaultTitle: 'System Processing Error',
      defaultDescription: 'An unexpected error occurred during operation execution. All data remains safe in store-and-forward queue.',
      badgeColor: 'bg-rose-500/15 text-rose-300 border-rose-500/35 shadow-sm shadow-rose-950/40'
    },
    'network': {
      icon: WifiOff,
      badgeText: 'NETWORK DISCONNECTED',
      defaultTitle: 'Connection Interrupted',
      defaultDescription: 'Unable to connect to the backend server. Please check your network connection and retry.',
      badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/35 shadow-sm'
    },
    'session_expired': {
      icon: LogOut,
      badgeText: 'AUTH • SESSION EXPIRED',
      defaultTitle: 'Authentication Session Expired',
      defaultDescription: 'Your authentication token has expired. Please sign in again to restore your active workspace session.',
      badgeColor: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35 shadow-sm'
    }
  };

  const config = errorConfigs[type];
  const IconComponent = config.icon;

  return (
    <div className="max-w-xl mx-auto py-12 px-4 animate-fade-in text-[var(--color-text-primary)]">
      <div className="glass-level-3 border border-[var(--color-border-subtle)] rounded-2xl p-8 shadow-2xl relative overflow-hidden text-center space-y-5">
        
        {/* Top Header Badge */}
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider border ${config.badgeColor}`}>
          <IconComponent className="w-4 h-4 shrink-0" />
          <span>{config.badgeText}</span>
        </div>

        {/* Central Icon */}
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-accent)] flex items-center justify-center text-[var(--color-interactive-primary)] shadow-glow-cyan">
            <IconComponent className="w-8 h-8 text-[var(--color-interactive-primary)]" />
          </div>
        </div>

        {/* Title & Description */}
        <div className="space-y-2">
          <h2 className="text-xl font-bold font-display text-[var(--color-text-primary)] tracking-tight">
            {title || config.defaultTitle}
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)] max-w-md mx-auto leading-relaxed">
            {description || config.defaultDescription}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {onRetry && (
            <Button
              variant="primary"
              size="sm"
              onClick={onRetry}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Retry Action
            </Button>
          )}

          {onNavigateHome && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onNavigateHome}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Return to Dashboard
            </Button>
          )}

          {type === 'session_expired' && onLogout && (
            <Button
              variant="cyan"
              size="sm"
              onClick={onLogout}
              leftIcon={<LogOut className="w-4 h-4" />}
            >
              Sign In Again
            </Button>
          )}
        </div>

        <p className="text-[10px] text-[var(--color-text-muted)] font-mono">
          VeriReview AI Error Framework • Incident Handled Safely
        </p>
      </div>
    </div>
  );
};

