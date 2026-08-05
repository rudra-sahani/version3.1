import React from 'react';
import { ShieldAlert, Lock, ArrowLeft, UserCheck, Sparkles, KeyRound } from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { UserRole } from '../../shared/types/common.js';
import { NavigationItem } from '../config/navigation.ts';

interface AccessRestrictedViewProps {
  item?: NavigationItem;
  currentUser: UserProfile;
  onNavigate: (tab: string) => void;
  onSelectRole?: (role: UserRole) => void;
}

export const AccessRestrictedView: React.FC<AccessRestrictedViewProps> = ({
  item,
  currentUser,
  onNavigate,
  onSelectRole
}) => {
  const IconComponent = item?.icon || Lock;

  return (
    <div className="max-w-3xl mx-auto py-12 px-4 animate-fade-in text-[var(--color-text-primary)]">
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-8 shadow-2xl relative overflow-hidden text-center space-y-6">
        {/* Background glow accent */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-mono font-bold uppercase tracking-wider">
          <ShieldAlert className="w-4 h-4" />
          <span>Access Restricted &bull; RBAC Governance Policy</span>
        </div>

        {/* Module Icon Header */}
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] flex items-center justify-center text-cyan-600 dark:text-cyan-300 shadow-inner relative">
            <IconComponent className="w-8 h-8 text-cyan-600 dark:text-cyan-300" />
            <div className="absolute -bottom-1 -right-1 bg-amber-500 text-slate-950 p-1 rounded-full shadow">
              <Lock className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Title & Description */}
        <div className="space-y-2">
          <h2 className="text-2xl font-display font-bold text-[var(--color-text-primary)] tracking-tight">
            {item ? `${item.title} Is Restricted` : 'Module Access Restricted'}
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)] max-w-lg mx-auto leading-relaxed">
            {item?.description || 'Your current user role lacks the required administrative permissions to access this workspace module.'}
          </p>
        </div>

        {/* Role & Permission Matrix Details Card */}
        <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl p-4 max-w-md mx-auto text-left space-y-3">
          <div className="flex items-center justify-between text-xs border-b border-[var(--color-border-subtle)] pb-2">
            <span className="text-[var(--color-text-muted)] font-mono uppercase text-[10px]">Your Current Role</span>
            <span className="font-bold text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] px-2.5 py-0.5 rounded font-mono border border-[var(--color-border-subtle)]">
              {currentUser.role}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs border-b border-[var(--color-border-subtle)] pb-2">
            <span className="text-[var(--color-text-muted)] font-mono uppercase text-[10px]">Required Privileges</span>
            <span className="font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded font-mono border border-amber-500/30">
              {item?.requiredRoleLabel || 'HR_ADMIN or OWNER'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--color-text-muted)] font-mono uppercase text-[10px]">Required Permission</span>
            <span className="font-mono text-[var(--color-text-secondary)] text-[11px]">
              {item?.requiredPermissions.join(', ') || 'governance:access'}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onNavigate('dashboard')}
            className="w-full sm:w-auto px-5 py-2.5 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-[var(--color-text-primary)] text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4 text-cyan-600 dark:text-cyan-300" />
            <span>Return to Dashboard</span>
          </button>

          {onSelectRole && (
            <button
              onClick={() => onSelectRole('HR_ADMIN')}
              className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-purple-900/30 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-purple-200" />
              <span>Switch to HR Admin Demo Role</span>
            </button>
          )}
        </div>

        <p className="text-[10px] text-[var(--color-text-muted)] font-mono">
          VeriReview RBAC Policy &bull; Permission-Driven Navigation Security Engine
        </p>
      </div>
    </div>
  );
};
