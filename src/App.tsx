import React, { useState, useEffect } from 'react';
import { Sparkles, ArrowRight, ShieldCheck, X } from 'lucide-react';
import { Navbar } from './components/Navbar.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { LoginView } from './components/LoginView.tsx';
import { PublicLandingView } from './components/PublicLandingView.tsx';
import { EmployeeDashboard } from './components/EmployeeDashboard.tsx';
import { ManagerDashboard } from './components/ManagerDashboard.tsx';
import { HrDashboard } from './components/HrDashboard.tsx';
import { ReviewWorkspace } from './components/ReviewWorkspace.tsx';
import { FeedbackSubmissionModal } from './components/FeedbackSubmissionModal.tsx';
import { AuditCenterView } from './components/AuditCenterView.tsx';
import { OnboardingWelcomeView } from './components/OnboardingWelcomeView.tsx';
import { CreateOrganizationWizard } from './components/CreateOrganizationWizard.tsx';
import { JoinOrganizationModal } from './components/JoinOrganizationModal.tsx';
import { InvitationManagementModal } from './components/InvitationManagementModal.tsx';
import { OrganizationDashboardView } from './components/OrganizationDashboardView.tsx';
import { EmployeeDirectoryView } from './components/EmployeeDirectoryView.tsx';
import { DepartmentDirectoryView } from './components/DepartmentDirectoryView.tsx';
import { TeamDirectoryView } from './components/TeamDirectoryView.tsx';
import { WorkforceImportView } from './components/WorkforceImportView.tsx';
import { ReviewCycleDashboardView } from './components/ReviewCycleDashboardView.tsx';
import { EmployeeReviewHubView } from './components/EmployeeReviewHubView.tsx';
import { ManagerReviewHubView } from './components/ManagerReviewHubView.tsx';
import { EnterpriseSettingsCenterView } from './components/EnterpriseSettingsCenterView.tsx';
import { OperationsQueueView } from './components/OperationsQueueView.tsx';
import { AgentMatrixView } from './components/AgentMatrixView.tsx';
import { SystemHealthView } from './components/SystemHealthView.tsx';
import { UserDirectoryView } from './components/UserDirectoryView.tsx';
import { ExecutiveAnalyticsView } from './components/ExecutiveAnalyticsView.tsx';
import { AccessRestrictedView } from './components/AccessRestrictedView.tsx';
import { CommandMenu } from './components/CommandMenu.tsx';
import { getNavItemByRoute, getNavItemVisibility } from './config/navigation.ts';
import { ToastProvider } from './components/ui/Toast.tsx';
import { UserProfile } from '../shared/types/api-contracts.js';
import { UserRole } from '../shared/types/common.js';
import { apiClient } from './lib/api.ts';

export function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [teamEmployees, setTeamEmployees] = useState<UserProfile[]>([]);
  const [showPublicLanding, setShowPublicLanding] = useState<boolean>(false);
  const [onboardingMode, setOnboardingMode] = useState<'welcome' | 'create' | 'join' | null>(null);
  const [showInvitationsModal, setShowInvitationsModal] = useState<boolean>(false);
  const [selectedDeptForTeams, setSelectedDeptForTeams] = useState<string | undefined>(undefined);

  // Dedicated Demo Sandbox Mode state
  const [isDemoMode, setIsDemoMode] = useState<boolean>(
    typeof window !== 'undefined' && (window.location.pathname.startsWith('/demo') || window.location.hash.includes('demo'))
  );
  const [demoRole, setDemoRole] = useState<UserRole>('HR_ADMIN');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('verireview_sidebar_collapsed') === 'true';
    }
    return false;
  });
  const [isSearchModalOpen, setIsSearchModalOpen] = useState<boolean>(false);

  // Sync sidebar collapse state to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('verireview_sidebar_collapsed', isSidebarCollapsed ? 'true' : 'false');
    }
  }, [isSidebarCollapsed]);

  // Global Keyboard Shortcuts (Cmd+B / Ctrl+B for Sidebar toggle, Cmd+K / Ctrl+K for search)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsSidebarCollapsed((prev) => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Restore authenticated session on mount via GET /api/v1/auth/me
  useEffect(() => {
    const savedToken = localStorage.getItem('verireview_token');
    if (savedToken) {
      apiClient.get('/api/v1/auth/me')
        .then((data) => {
          if (data.success && data.data) {
            setCurrentUser(data.data);
            setAuthToken(savedToken);
            setShowPublicLanding(false);
          } else {
            localStorage.removeItem('verireview_token');
            if (!isDemoMode) setShowPublicLanding(true);
          }
        })
        .catch(() => {
          localStorage.removeItem('verireview_token');
          if (!isDemoMode) setShowPublicLanding(true);
        });
    } else if (!isDemoMode) {
      setShowPublicLanding(true);
    }
  }, [isDemoMode]);

  // Handle Demo Mode Enter & Role Switch
  const handleEnterDemoMode = async (role: UserRole = 'HR_ADMIN') => {
    setIsDemoMode(true);
    setShowPublicLanding(false);
    setDemoRole(role);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/demo');
    }
    const demoEmail =
      role === 'HR_ADMIN'
        ? 'hr.admin@verireview.ai'
        : role === 'MANAGER'
        ? 'marcus.manager@verireview.ai'
        : 'alex.employee@verireview.ai';

    try {
      const data = await apiClient.post('/api/v1/auth/login', { email: demoEmail, password: 'VeriReview2026!' });
      if (data.success && data.data) {
        const token = data.data.accessToken || data.data.token;
        setCurrentUser(data.data.user);
        setAuthToken(token);
      }
    } catch (err) {
      console.error('Error entering demo mode:', err);
    }
  };

  const handleExitDemoMode = () => {
    setIsDemoMode(false);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
    }
    const savedToken = localStorage.getItem('verireview_token');
    if (!savedToken) {
      setCurrentUser(null);
      setAuthToken(null);
      setShowPublicLanding(true);
    }
  };

  // Login helper for role login in demo mode
  const handleRoleLogin = async (email: string) => {
    setShowPublicLanding(false);
    try {
      const data = await apiClient.post('/api/v1/auth/login', { email, password: 'VeriReview2026!' });
      if (data.success && data.data) {
        const token = data.data.accessToken || data.data.token;
        setCurrentUser(data.data.user);
        setAuthToken(token);
        if (token) localStorage.setItem('verireview_token', token);
      }
    } catch (err) {
      console.error('Role login error:', err);
    }
  };

  const handleLogout = async () => {
    if (authToken) {
      try {
        await apiClient.post('/api/v1/auth/logout');
      } catch (err) {
        console.error('Logout request error:', err);
      }
    }
    localStorage.removeItem('verireview_token');
    setCurrentUser(null);
    setAuthToken(null);
    setIsDemoMode(false);
    setShowPublicLanding(true);
  };

  // Fetch team list for managers/HR
  useEffect(() => {
    if (currentUser && (currentUser.role === 'MANAGER' || currentUser.role === 'HR_ADMIN') && authToken) {
      apiClient.get('/api/v1/users/team')
        .then((data) => {
          if (data.success) setTeamEmployees(data.data);
        })
        .catch((err) => console.error('Error fetching team employees:', err));
    }
  }, [currentUser, authToken]);

  if (showPublicLanding) {
    return (
      <ToastProvider>
        <PublicLandingView
          onSignIn={() => {
            setShowPublicLanding(false);
            setIsDemoMode(false);
          }}
          onGetStarted={() => {
            setShowPublicLanding(false);
            setIsDemoMode(false);
          }}
          onDemoLogin={(email) => handleRoleLogin(email)}
          onExploreDemo={() => {
            handleEnterDemoMode('HR_ADMIN');
          }}
        />
      </ToastProvider>
    );
  }

  if (!currentUser) {
    return (
      <ToastProvider>
        <LoginView
          onBackToLanding={() => setShowPublicLanding(true)}
          onLoginSuccess={(user, token) => {
            setCurrentUser(user);
            setAuthToken(token);
            setIsDemoMode(false);
            if (!user.organization_id) {
              setOnboardingMode('welcome');
            }
          }}
        />
      </ToastProvider>
    );
  }

  // Handle post-auth onboarding for users without an organization
  if (!currentUser.organization_id && onboardingMode !== null && !isDemoMode) {
    if (onboardingMode === 'welcome') {
      return (
        <ToastProvider>
          <OnboardingWelcomeView
            currentUser={currentUser}
            onCreateOrg={() => setOnboardingMode('create')}
            onJoinOrg={() => setOnboardingMode('join')}
            onLogout={handleLogout}
          />
        </ToastProvider>
      );
    }

    if (onboardingMode === 'create') {
      return (
        <ToastProvider>
          <CreateOrganizationWizard
            currentUser={currentUser}
            authToken={authToken || ''}
            onSuccess={(orgData, updatedUser) => {
              setCurrentUser(updatedUser);
              setOnboardingMode(null);
              setCurrentTab('organization');
            }}
            onCancel={() => setOnboardingMode('welcome')}
          />
        </ToastProvider>
      );
    }

    if (onboardingMode === 'join') {
      return (
        <ToastProvider>
          <JoinOrganizationModal
            currentUser={currentUser}
            authToken={authToken || ''}
            onSuccess={(orgData, updatedUser) => {
              setCurrentUser(updatedUser);
              setOnboardingMode(null);
              setCurrentTab('organization');
            }}
            onCancel={() => setOnboardingMode('welcome')}
          />
        </ToastProvider>
      );
    }
  }

  const activeNavItem = getNavItemByRoute(currentTab);
  const activeItemVisibility = activeNavItem
    ? getNavItemVisibility(activeNavItem, currentUser.role)
    : 'VISIBLE';

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[var(--color-bg-app)] text-[var(--color-text-primary)] flex flex-col font-sans antialiased selection:bg-[#51E2F5]/30 selection:text-white relative bg-grid-pattern transition-colors duration-200">
        {/* Subtle Ambient Radial Lighting Layer */}
        <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[var(--color-bg-elevated)]/40 via-transparent to-transparent pointer-events-none z-0" />
        
        {/* Top Banner when in Demo Sandbox Mode */}
        {isDemoMode && (
          <div className="bg-gradient-to-r from-amber-950 via-[#080C14] to-amber-950 border-b border-amber-500/30 px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-3 text-amber-200 sticky top-0 z-50 shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-2 font-mono">
              <Sparkles className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
              <span className="font-bold uppercase tracking-wider text-amber-300">Demo Sandbox Active</span>
              <span className="hidden md:inline text-slate-400">— Exploring interactive sample 360° performance dataset</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 bg-[#0E1626]/90 px-2 py-1 rounded-lg border border-amber-500/30">
                <span className="text-[10px] text-slate-400 font-mono pr-1">Persona:</span>
                <button
                  onClick={() => handleEnterDemoMode('HR_ADMIN')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                    currentUser?.role === 'HR_ADMIN' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  HR Admin
                </button>
                <button
                  onClick={() => handleEnterDemoMode('MANAGER')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                    currentUser?.role === 'MANAGER' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Manager
                </button>
                <button
                  onClick={() => handleEnterDemoMode('EMPLOYEE')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                    currentUser?.role === 'EMPLOYEE' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Employee
                </button>
              </div>
              <button
                onClick={handleExitDemoMode}
                className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition-all shadow flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Exit Demo Mode</span>
              </button>
            </div>
          </div>
        )}

        {/* Top Navbar */}
        <Navbar
          currentUser={currentUser}
          onSelectRole={(role) => handleEnterDemoMode(role)}
          onLogout={handleLogout}
          currentTab={currentTab}
          onNavigate={(tab) => {
            setCurrentTab(tab);
            if (tab !== 'workspace') setActiveReviewId(null);
          }}
          onOpenPublicLanding={() => setShowPublicLanding(true)}
          isDemoMode={isDemoMode}
          onEnterDemoMode={() => handleEnterDemoMode('HR_ADMIN')}
          onExitDemoMode={handleExitDemoMode}
          onOpenSearch={() => setIsSearchModalOpen(true)}
        />

        <div className="flex-1 flex overflow-hidden relative z-10">
          {/* Left Sidebar */}
          <Sidebar
            currentTab={currentTab}
            onNavigate={(tab) => {
              setCurrentTab(tab);
              if (tab !== 'workspace') setActiveReviewId(null);
            }}
            userRole={currentUser.role}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          />

          {/* Main Content Workspace Container */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            <div key={currentTab} className="animate-fade-in transform-gpu transition-all duration-200">
              {activeNavItem && activeItemVisibility !== 'VISIBLE' ? (
                <AccessRestrictedView
                  item={activeNavItem}
                  currentUser={currentUser}
                  onNavigate={(tab) => setCurrentTab(tab)}
                  onSelectRole={(role) => handleEnterDemoMode(role)}
                />
              ) : (
                <>
                  {currentTab === 'organization' && (
                    <OrganizationDashboardView
                      currentUser={currentUser}
                      authToken={authToken || ''}
                      onOpenInvitations={() => setShowInvitationsModal(true)}
                      onNavigateToReviews={() => setCurrentTab('reviews')}
                      onNavigateToSettings={() => setCurrentTab('settings')}
                    />
                  )}

                  {currentTab === 'employees' && (
                    <EmployeeDirectoryView
                      currentUser={currentUser}
                      authToken={authToken || ''}
                    />
                  )}

                  {currentTab === 'departments' && (
                    <DepartmentDirectoryView
                      currentUser={currentUser}
                      authToken={authToken || ''}
                      onNavigateToTeams={(deptId) => {
                        setSelectedDeptForTeams(deptId);
                        setCurrentTab('teams');
                      }}
                    />
                  )}

                  {currentTab === 'teams' && (
                    <TeamDirectoryView
                      currentUser={currentUser}
                      authToken={authToken || ''}
                      initialDepartmentId={selectedDeptForTeams}
                    />
                  )}

                  {currentTab === 'workforce-import' && (
                    <WorkforceImportView
                      currentUser={currentUser}
                      authToken={authToken || ''}
                      onNavigateToEmployees={() => setCurrentTab('employees')}
                    />
                  )}

                  {currentTab === 'review-cycles' && (
                    currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN' ? (
                      <ReviewCycleDashboardView
                        currentUser={currentUser}
                        authToken={authToken || ''}
                        onSelectReview={(reviewId) => {
                          setActiveReviewId(reviewId);
                          setCurrentTab('workspace');
                        }}
                      />
                    ) : currentUser.role === 'MANAGER' ? (
                      <ManagerReviewHubView
                        currentUser={currentUser}
                        authToken={authToken || ''}
                        onOpenWorkspace={(reviewId) => {
                          setActiveReviewId(reviewId);
                          setCurrentTab('workspace');
                        }}
                      />
                    ) : (
                      <EmployeeReviewHubView
                        currentUser={currentUser}
                        authToken={authToken || ''}
                        onOpenWorkspace={(reviewId) => {
                          setActiveReviewId(reviewId);
                          setCurrentTab('workspace');
                        }}
                      />
                    )
                  )}

                  {currentTab === 'dashboard' && (
                    currentUser.role === 'EMPLOYEE' ? (
                      <EmployeeDashboard currentUser={currentUser} />
                    ) : currentUser.role === 'MANAGER' ? (
                      <ManagerDashboard
                        currentUser={currentUser}
                        onOpenWorkspace={(reviewId) => {
                          setActiveReviewId(reviewId);
                          setCurrentTab('workspace');
                        }}
                      />
                    ) : (
                      <HrDashboard
                        currentUser={currentUser}
                        onNavigate={(tab) => setCurrentTab(tab)}
                      />
                    )
                  )}

                  {(currentTab === 'reviews' || currentTab === 'workspace') && (
                    activeReviewId ? (
                      <ReviewWorkspace
                        reviewId={activeReviewId}
                        currentUser={currentUser}
                        onBack={() => {
                          setActiveReviewId(null);
                          setCurrentTab('reviews');
                        }}
                        onFinalized={() => {
                          setActiveReviewId(null);
                          setCurrentTab('dashboard');
                        }}
                      />
                    ) : (
                      <ManagerDashboard
                        currentUser={currentUser}
                        onOpenWorkspace={(reviewId) => {
                          setActiveReviewId(reviewId);
                          setCurrentTab('workspace');
                        }}
                      />
                    )
                  )}

                  {currentTab === 'feedback' && (
                    <div className="py-2">
                      <FeedbackSubmissionModal
                        currentUser={currentUser}
                        employees={teamEmployees}
                        onSubmitSuccess={() => {
                          setCurrentTab('dashboard');
                        }}
                      />
                    </div>
                  )}

                  {currentTab === 'evidence' && (
                    <div className="glass-level-2 border border-[#51E2F5]/25 rounded-2xl p-6 shadow-2xl space-y-4">
                      <div className="flex items-center justify-between pb-4 border-b border-[#A28089]/20">
                        <div>
                          <h1 className="text-xl font-bold text-white font-display tracking-tight">Evidence Explorer & Query Hub</h1>
                          <p className="text-xs text-slate-300 mt-1">View and inspect all normalized evidence nodes indexed across review cycles.</p>
                        </div>
                        <span className="text-[10px] font-mono text-[#51E2F5] bg-[#51E2F5]/10 border border-[#51E2F5]/30 px-2.5 py-1 rounded-full font-bold">
                          Indexed Evidence Database
                        </span>
                      </div>
                      <div className="p-8 text-center text-xs text-slate-300 bg-[#131F33]/60 border border-[#A28089]/20 rounded-xl space-y-2">
                        <Sparkles className="w-6 h-6 text-[#51E2F5] mx-auto animate-pulse" />
                        <p className="font-semibold text-white">Select a review cycle from Manager Dashboard or Review Workspace to inspect linked evidence claims.</p>
                      </div>
                    </div>
                  )}

                  {currentTab === 'bias' && (
                    <div className="glass-level-2 border border-amber-500/25 rounded-2xl p-6 shadow-2xl space-y-4">
                      <div className="flex items-center justify-between pb-4 border-b border-[#A28089]/20">
                        <div>
                          <h1 className="text-xl font-bold text-white font-display tracking-tight">Bias Analysis & Guardrails Panel</h1>
                          <p className="text-xs text-slate-300 mt-1">System-wide detection of source imbalance, recency weight, sentiment extremity, and unsupported claims.</p>
                        </div>
                        <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full font-bold">
                          4 Rule Engines Operational
                        </span>
                      </div>
                      <div className="p-8 text-center text-xs text-slate-300 bg-[#131F33]/60 border border-[#A28089]/20 rounded-xl space-y-2">
                        <ShieldCheck className="w-6 h-6 text-amber-400 mx-auto" />
                        <p className="font-semibold text-white">Open active Review Workspace to view and acknowledge high-severity bias flags.</p>
                      </div>
                    </div>
                  )}

                  {currentTab === 'audit' && (
                    <AuditCenterView currentUser={currentUser} />
                  )}

                  {currentTab === 'ops-queue' && (
                    <OperationsQueueView currentUser={currentUser} />
                  )}

                  {currentTab === 'agents-health' && (
                    <AgentMatrixView currentUser={currentUser} />
                  )}

                  {currentTab === 'system-health' && (
                    <SystemHealthView currentUser={currentUser} />
                  )}

                  {currentTab === 'users' && (
                    <UserDirectoryView currentUser={currentUser} authToken={authToken || ''} />
                  )}

                  {currentTab === 'settings' && (
                    <EnterpriseSettingsCenterView
                      currentUser={currentUser}
                      authToken={authToken || ''}
                    />
                  )}

                  {currentTab === 'executive-analytics' && (
                    <ExecutiveAnalyticsView
                      currentUser={currentUser}
                      authToken={authToken || ''}
                      onNavigate={(tab) => setCurrentTab(tab)}
                    />
                  )}
                </>
              )}
            </div>
          </main>
        </div>

        {showInvitationsModal && (
          <InvitationManagementModal
            currentUser={currentUser}
            authToken={authToken || ''}
            onClose={() => setShowInvitationsModal(false)}
          />
        )}

        <CommandMenu
          isOpen={isSearchModalOpen}
          onClose={() => setIsSearchModalOpen(false)}
          onNavigate={(tab) => {
            setCurrentTab(tab);
            if (tab !== 'workspace') setActiveReviewId(null);
          }}
          userRole={currentUser.role}
        />

      </div>
    </ToastProvider>
  );
}

export default App;
