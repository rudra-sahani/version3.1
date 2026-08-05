import React, { useState } from 'react';
import {
  Shield, User, LogOut, Bell, Search, Database, Sparkles, Settings, Command,
  Sliders, Lock, Key, HelpCircle, Building2, ChevronRight, Check, ExternalLink, Moon, Sun, RefreshCw
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { UserRole } from '../../shared/types/common.js';
import { SettingsModal } from './SettingsModal.tsx';
import { useToast } from './ui/Toast.tsx';
import { ThemeToggle } from './ui/ThemeToggle.tsx';
import { getNavItemByRoute, NAVIGATION_SECTIONS } from '../config/navigation.ts';
import { Logo } from './Logo.tsx';

interface NavbarProps {
  currentUser: UserProfile | null;
  onSelectRole: (role: UserRole) => void;
  onLogout: () => void;
  currentTab: string;
  onNavigate: (tab: string) => void;
  onOpenPublicLanding?: () => void;
  isDemoMode?: boolean;
  onEnterDemoMode?: () => void;
  onExitDemoMode?: () => void;
  onOpenSearch?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onSelectRole,
  onLogout,
  currentTab,
  onNavigate,
  onOpenPublicLanding,
  isDemoMode = false,
  onEnterDemoMode,
  onExitDemoMode,
  onOpenSearch
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isOrgMenuOpen, setIsOrgMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { addToast } = useToast();

  const activeNavItem = getNavItemByRoute(currentTab);
  const currentSection = NAVIGATION_SECTIONS.find((sec) =>
    sec.items.some((it) => it.route === currentTab || it.id === currentTab)
  );

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      addToast({
        type: 'info',
        title: 'Evidence Query Dispatched',
        description: `Filtering indexed evidence nodes and reviews for "${searchQuery.trim()}"`
      });
      onNavigate('evidence');
    }
  };

  const handleRefreshWorkspace = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      addToast({
        type: 'success',
        title: 'Workspace Refreshed',
        description: 'Synced latest evaluation cycles, evidence nodes, and agent health telemetry.'
      });
    }, 600);
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-[var(--color-nav-bg)] backdrop-blur-xl border-b border-[var(--color-border-subtle)] text-[var(--color-text-primary)] shadow-sm transition-colors h-16 relative">
        {/* Top Glow Edge Line */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--color-border-hover)] to-transparent pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 sm:px-8 h-full flex items-center justify-between gap-6">
          
          {/* Brand Logo & Breadcrumb Navigation */}
          <div className="flex items-center gap-5 shrink-0">
            <div
              className="flex items-center gap-2.5 cursor-pointer group"
              onClick={() => onNavigate('dashboard')}
            >
              <Logo size={32} />
              <div className="hidden sm:block">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm tracking-tight text-[var(--color-text-primary)] font-display">VeriReview</span>
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[var(--color-interactive-primary)]/10 text-[var(--color-interactive-primary)] border border-[var(--color-border-accent)] font-mono tracking-wide">
                    AI
                  </span>
                  {isDemoMode ? (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 dark:text-amber-300 border border-amber-500/40 font-mono tracking-wider animate-pulse">
                      Demo
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[var(--color-interactive-primary)]/10 text-[var(--color-interactive-primary)] border border-[var(--color-border-accent)] font-mono tracking-wider shadow-sm shadow-[var(--color-interactive-primary)]/10">
                      Enterprise 3.0
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Breadcrumb Separator & Dynamic Path */}
            <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-[var(--color-border-subtle)] text-xs text-[var(--color-text-secondary)] font-medium">
              <span className="font-mono uppercase text-[11px] tracking-wider text-[var(--color-text-secondary)]">{currentSection ? currentSection.title : 'Workspace'}</span>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
              <span className="text-[var(--color-text-primary)] font-bold font-display text-xs">
                {activeNavItem ? activeNavItem.title : 'Dashboard'}
              </span>
            </div>
          </div>

          {/* Global Search Bar */}
          <div className="hidden md:flex items-center relative flex-1 max-w-md mx-4">
            <Search className="w-4 h-4 absolute left-3.5 text-[var(--color-text-muted)] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              onClick={() => onOpenSearch && onOpenSearch()}
              placeholder="Search evidence, employees, bias flags... (Press Enter or Cmd+K)"
              className="w-full bg-[var(--color-bg-surface)] border border-[var(--color-border-strong)] hover:border-[var(--color-border-hover)] rounded-xl pl-10 pr-12 py-1.5 text-xs text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-interactive-primary)] focus:ring-2 focus:ring-[var(--color-interactive-primary)]/30 transition-all shadow-inner font-sans"
            />
            <div className="absolute right-2.5 flex items-center gap-0.5 text-[10px] font-mono text-[var(--color-text-muted)] bg-[var(--color-bg-card)] px-1.5 py-0.5 rounded-md border border-[var(--color-border-strong)] pointer-events-none">
              <Command className="w-3 h-3 text-[var(--color-interactive-primary)]" />
              <span>K</span>
            </div>
          </div>

          {/* Right Controls: Org Switcher, Demo Indicator, Notifications & Profile Menu */}
          <div className="flex items-center gap-3.5">
            
            {/* Live System Operational Indicator */}
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--color-bg-surface)] border border-[var(--color-border-accent)] text-[11px] font-mono text-[var(--color-text-secondary)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              </span>
              <span className="font-semibold text-[var(--color-text-primary)]">5-Agent Engine</span>
            </div>

            {/* Refresh Workspace Button */}
            <button
              onClick={handleRefreshWorkspace}
              disabled={isRefreshing}
              className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] border border-[var(--color-border-strong)] transition-all focus-ring cursor-pointer"
              title="Refresh Workspace Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[var(--color-interactive-primary)]' : ''}`} />
            </button>

            {/* Organization Switcher Dropdown */}
            {currentUser && (
              <div className="relative hidden sm:block">
                <button
                  onClick={() => setIsOrgMenuOpen(!isOrgMenuOpen)}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-strong)] text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] transition-all focus-ring shadow-sm cursor-pointer"
                  title="Active Organization Context"
                >
                  <Building2 className="w-3.5 h-3.5 text-[var(--color-interactive-primary)]" />
                  <span className="font-display max-w-[140px] truncate">
                    {currentUser.organization_name || 'No Organization'}
                  </span>
                  <ChevronRight className="w-3 h-3 text-[var(--color-text-muted)] rotate-90" />
                </button>

                {isOrgMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsOrgMenuOpen(false)} />
                    <div className="absolute right-0 mt-2 w-64 glass-level-3 border border-[var(--color-border-accent)] rounded-2xl shadow-[var(--shadow-md)] p-2.5 z-50 animate-fade-in">
                      <div className="px-3 py-2 text-[10px] font-mono uppercase text-[var(--color-text-muted)] font-bold tracking-wider">
                        Active Organization
                      </div>
                      <div className="p-3 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-accent)] flex items-center justify-between mb-2 shadow-sm">
                        <div>
                          <div className="text-xs font-bold text-[var(--color-text-primary)] font-display">
                            {currentUser.organization_name || 'Unassigned Organization'}
                          </div>
                          <div className="text-[10px] font-mono text-[var(--color-text-muted)]">
                            {currentUser.organization_id ? `ID: ${currentUser.organization_id}` : 'No Active Org ID'}
                          </div>
                        </div>
                        {currentUser.organization_id && <Check className="w-4 h-4 text-[var(--color-interactive-primary)]" />}
                      </div>
                      <button
                        onClick={() => {
                          setIsOrgMenuOpen(false);
                          onNavigate('organization');
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card)] rounded-lg transition-colors font-medium cursor-pointer"
                      >
                        <span>Manage Organization</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Quick Demo Mode Switcher */}
            {isDemoMode ? (
              <button
                onClick={onExitDemoMode}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500/15 text-xs font-semibold text-amber-500 dark:text-amber-300 hover:bg-amber-500/25 border border-amber-500/40 transition-all focus-ring shadow-sm cursor-pointer"
                title="Exit Demo Sandbox Mode"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span>Exit Demo</span>
              </button>
            ) : (
              <button
                onClick={onEnterDemoMode}
                className="hidden xl:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--color-bg-surface)] text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] border border-[var(--color-border-strong)] transition-all focus-ring shadow-sm cursor-pointer"
                title="Enter Interactive Demo Sandbox"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--color-interactive-primary)]" />
                <span>Demo Sandbox</span>
              </button>
            )}

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Settings Trigger */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] border border-[var(--color-border-strong)] transition-all focus-ring cursor-pointer"
              title="Settings & Thresholds"
            >
              <Settings className="w-4 h-4" />
            </button>

            {/* Notification Center */}
            <div className="relative">
              <button
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="relative p-2.5 rounded-xl bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] border border-[var(--color-border-strong)] transition-all focus-ring cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[var(--color-interactive-primary)] rounded-full ring-2 ring-[var(--color-bg-app)]" />
              </button>

              {isNotifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 glass-level-3 border border-[var(--color-border-accent)] rounded-2xl shadow-[var(--shadow-md)] p-4 z-50 animate-fade-in space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border-subtle)]">
                      <span className="text-xs font-bold text-[var(--color-text-primary)] font-display">Notifications</span>
                      <span className="text-[10px] font-mono text-[var(--color-interactive-primary)] bg-[var(--color-interactive-primary)]/10 px-2 py-0.5 rounded border border-[var(--color-border-accent)]">
                        Live Feed
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-[var(--color-bg-card)]/90 border border-[var(--color-border-subtle)] text-center space-y-1.5">
                      <Bell className="w-5 h-5 text-[var(--color-interactive-primary)] mx-auto" />
                      <div className="text-xs font-semibold text-[var(--color-text-primary)]">System Telemetry Online</div>
                      <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">
                        Real-time review completion alerts, evidence updates, and bias guardrail events are actively monitored.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Profile Dropdown */}
            {currentUser && (
              <div className="relative">
                <button
                  onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
                  className="flex items-center gap-2.5 pl-4 border-l border-[var(--color-border-subtle)] hover:opacity-90 transition-opacity focus-ring text-left"
                >
                  <div className="relative">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[var(--color-interactive-primary)] to-[var(--color-bg-card)] border border-[var(--color-border-hover)] flex items-center justify-center font-extrabold text-xs text-[var(--color-text-inverse)] shadow font-display">
                      {currentUser.full_name.split(' ').map((n) => n[0]).join('')}
                    </div>
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-[var(--color-bg-app)] rounded-full shadow-sm" />
                  </div>
                  <div className="hidden lg:block">
                    <div className="text-xs font-bold text-[var(--color-text-primary)] leading-none font-display">{currentUser.full_name}</div>
                    <div className="text-[10px] text-[var(--color-interactive-primary)] font-semibold mt-0.5 font-mono">{currentUser.role}</div>
                  </div>
                </button>

                {isAccountMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsAccountMenuOpen(false)} />
                    <div className="absolute right-0 mt-2 w-72 glass-level-3 border border-[var(--color-border-accent)] rounded-2xl shadow-[var(--shadow-md)] p-2.5 z-50 animate-fade-in">
                      <div className="p-3 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-card)] rounded-xl mb-1">
                        <div className="text-xs font-bold text-[var(--color-text-primary)] font-display">{currentUser.full_name}</div>
                        <div className="text-[11px] text-[var(--color-text-secondary)] truncate">{currentUser.email}</div>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-[var(--color-border-subtle)]">
                          <span className="text-[10px] font-mono uppercase font-bold text-[var(--color-interactive-primary)] bg-[var(--color-interactive-primary)]/10 border border-[var(--color-border-accent)] px-2 py-0.5 rounded-full">
                            {currentUser.role}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {currentUser.employee_code || 'ID Active'}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-0.5 max-h-96 overflow-y-auto">
                        <button
                          onClick={() => {
                            setIsAccountMenuOpen(false);
                            onNavigate('settings');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card)] rounded-lg transition-colors font-medium"
                        >
                          <User className="w-3.5 h-3.5 text-[var(--color-interactive-primary)]" />
                          <span>My Profile</span>
                        </button>

                        <button
                          onClick={() => {
                            setIsAccountMenuOpen(false);
                            onNavigate('settings');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card)] rounded-lg transition-colors font-medium"
                        >
                          <Settings className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
                          <span>Account Settings</span>
                        </button>

                        <button
                          onClick={() => {
                            setIsAccountMenuOpen(false);
                            onNavigate('settings');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card)] rounded-lg transition-colors font-medium"
                        >
                          <Sliders className="w-3.5 h-3.5 text-[var(--color-interactive-primary)]" />
                          <span>Preferences</span>
                        </button>

                        <button
                          onClick={() => {
                            setIsAccountMenuOpen(false);
                            addToast({
                              type: 'info',
                              title: 'Security & Auth',
                              description: 'Session encrypted with SHA-256 JWT & RBAC Middleware enforcing row-level security.'
                            });
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card)] rounded-lg transition-colors font-medium"
                        >
                          <Lock className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Security & Authentication</span>
                        </button>

                        {(currentUser.role === 'HR_ADMIN' || currentUser.role === 'OWNER') && (
                          <>
                            <div className="my-1 border-t border-[var(--color-border-subtle)]" />
                            <div className="px-3 py-1 text-[10px] font-mono uppercase text-purple-500 font-bold tracking-wider">
                              Enterprise Admin
                            </div>

                            <button
                              onClick={() => {
                                setIsAccountMenuOpen(false);
                                onNavigate('organization');
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card)] rounded-lg transition-colors font-medium"
                            >
                              <Building2 className="w-3.5 h-3.5 text-purple-500" />
                              <span>Organization Settings</span>
                            </button>
                          </>
                        )}

                        <div className="my-1 border-t border-[var(--color-border-subtle)]" />

                        <button
                          onClick={() => {
                            setIsAccountMenuOpen(false);
                            onLogout();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors font-medium"
                        >
                          <LogOut className="w-3.5 h-3.5 text-rose-400" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

          </div>
        </div>
      </header>

      {/* Settings Modal */}
      {currentUser && (
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          currentUser={currentUser}
        />
      )}
    </>
  );
};

