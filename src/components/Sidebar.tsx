import React from 'react';
import { Lock, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { UserRole } from '../../shared/types/common.js';
import { NAVIGATION_SECTIONS, getNavItemVisibility } from '../config/navigation.ts';

interface SidebarProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
  userRole: UserRole;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onNavigate,
  userRole,
  isCollapsed = false,
  onToggleCollapse
}) => {
  return (
    <aside
      className={`glass-level-2 border-r border-[var(--color-border-accent)] text-[var(--color-text-secondary)] flex flex-col justify-between p-4 shrink-0 h-[calc(100vh-4rem)] sticky top-16 transition-[width] duration-250 ease-in-out z-30 shadow-[var(--shadow-md)] ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="space-y-5 overflow-y-auto pr-0.5 custom-scrollbar">
        {/* Top Collapse Toggle Header */}
        {onToggleCollapse && (
          <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between px-2'} pb-2.5 border-b border-[var(--color-border-subtle)]`}>
            {!isCollapsed && (
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                Navigation
              </span>
            )}
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg bg-[var(--color-bg-card)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] border border-[var(--color-border-subtle)] transition-all focus-ring cursor-pointer"
              title={isCollapsed ? 'Expand Sidebar (Cmd+B)' : 'Collapse Sidebar (Cmd+B)'}
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        )}

        {/* Grouped Navigation Sections */}
        {NAVIGATION_SECTIONS.map((section) => {
          const visibleItems = section.items.filter(
            (item) => getNavItemVisibility(item, userRole) !== 'HIDDEN'
          );

          if (visibleItems.length === 0) return null;

          return (
            <div key={section.id} className="space-y-1.5">
              {!isCollapsed ? (
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--color-brand-neutral)] px-2.5 mb-1.5">
                  {section.title}
                </div>
              ) : (
                <div className="w-full h-px bg-[var(--color-border-subtle)] my-2.5" title={section.title} />
              )}

              <nav className="space-y-1">
                {visibleItems.map((item) => {
                  const visibility = getNavItemVisibility(item, userRole);
                  const isDisabled = visibility === 'DISABLED';
                  const IconComponent = item.icon;
                  const isActive =
                    currentTab === item.route ||
                    (item.route === 'review-cycles' && (currentTab === 'employee-hub' || currentTab === 'manager-hub')) ||
                    (item.route === 'reviews' && currentTab === 'workspace');

                  return (
                    <button
                      key={item.id}
                      onClick={() => onNavigate(item.route)}
                      className={`w-full flex items-center ${
                        isCollapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                      } rounded-xl text-xs font-semibold transition-all duration-200 focus-ring relative group ${
                        isActive
                          ? 'bg-[var(--color-interactive-primary)]/10 text-[var(--color-interactive-primary)] border border-[var(--color-border-accent)] shadow-sm shadow-[var(--color-interactive-primary)]/10 font-bold'
                          : isDisabled
                          ? 'text-[var(--color-text-subtle)] hover:text-[var(--color-text-muted)] hover:bg-[var(--color-bg-card)]/50'
                          : 'hover:bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                      }`}
                      title={
                        isCollapsed
                          ? `${item.title}${isDisabled ? ' (Restricted)' : ''}`
                          : isDisabled
                          ? `Restricted: Requires ${item.requiredRoleLabel || 'higher privileges'}`
                          : item.description || item.title
                      }
                    >
                      {/* Active Left Pill Accent Indicator */}
                      {isActive && !isCollapsed && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-[var(--color-interactive-primary)] rounded-r-full shadow-sm shadow-[var(--color-interactive-primary)]/50" />
                      )}

                      <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? 'justify-center' : ''}`}>
                        <IconComponent
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive ? 'text-[var(--color-interactive-primary)]' : isDisabled ? 'text-[var(--color-text-subtle)]' : 'text-[var(--color-text-muted)] group-hover:text-[var(--color-text-primary)]'
                          }`}
                        />
                        {!isCollapsed && <span className="font-display truncate text-xs">{item.title}</span>}
                      </div>

                      {!isCollapsed && (
                        <div className="flex items-center gap-1 shrink-0 ml-1">
                          {isDisabled && <Lock className="w-3 h-3 text-amber-400/90" />}
                          {item.badge && <span className={item.badge.className}>{item.badge.text}</span>}
                        </div>
                      )}

                      {/* Collapsed Active Marker Dot */}
                      {isCollapsed && isActive && (
                        <span className="absolute right-1 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-[var(--color-interactive-primary)] rounded-full ring-2 ring-[var(--color-bg-app)] shadow-sm shadow-[var(--color-interactive-primary)]" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>

      {/* Footer Branding & Version */}
      <div className="pt-3.5 border-t border-[var(--color-border-subtle)] text-[11px] text-[var(--color-text-muted)] text-center flex flex-col items-center gap-1">
        {!isCollapsed ? (
          <>
            <div className="flex items-center justify-center gap-1.5 text-[var(--color-text-primary)] font-bold font-display text-xs">
              <Sparkles className="w-3.5 h-3.5 text-[var(--color-interactive-primary)] animate-pulse" />
              <span>VeriReview 3.0</span>
            </div>
            <div className="text-[10px] text-[var(--color-text-muted)] font-mono">5-Agent Matrix Active</div>
          </>
        ) : (
          <div className="p-1.5 rounded-lg bg-[var(--color-bg-card)] text-[var(--color-interactive-primary)]" title="VeriReview v3.0 5-Agent Engine">
            <Sparkles className="w-4 h-4 text-[var(--color-interactive-primary)]" />
          </div>
        )}
      </div>
    </aside>
  );
};

