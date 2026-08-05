import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Building2, Users, Layers, Repeat, ShieldCheck, Mail, Plus, Sparkles,
  AlertTriangle, CheckCircle2, TrendingUp, UserCog, Activity, FileText, ArrowUpRight
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';

interface OrganizationDashboardViewProps {
  currentUser: UserProfile;
  authToken: string;
  onOpenInvitations: () => void;
  onNavigateToReviews: () => void;
  onNavigateToSettings?: () => void;
}

export const OrganizationDashboardView: React.FC<OrganizationDashboardViewProps> = ({
  currentUser,
  authToken,
  onOpenInvitations,
  onNavigateToReviews,
  onNavigateToSettings
}) => {
  const [dashboardData, setDashboardData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'employees' | 'departments' | 'reviews' | 'activity'>('overview');
  const [selectedRoleUser, setSelectedRoleUser] = useState<string | null>(null);
  const [newRole, setNewRole] = useState<string>('EMPLOYEE');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const fetchDashboard = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.get('/api/v1/organization/dashboard');
      if (data.success && data.data) {
        setDashboardData(data.data);
      }
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [authToken]);

  const handleRoleChange = async (userId: string) => {
    try {
      const data = await apiClient.post('/api/v1/organization/users/role', { userId, role: newRole });
      if (data.success) {
        setActionMsg(`Role updated to ${newRole}`);
        setSelectedRoleUser(null);
        fetchDashboard();
      }
    } catch (err) {
      console.error('Role update error:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-64 flex items-center justify-center p-12 text-[var(--color-text-secondary)] text-sm">
        <div className="flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-purple-500 animate-spin" />
          <span>Loading Enterprise Organization Workspace...</span>
        </div>
      </div>
    );
  }

  const overview = dashboardData?.overview || {};
  const health = dashboardData?.health || {};
  const employees = dashboardData?.employees || [];
  const departments = dashboardData?.departments || [];
  const teams = dashboardData?.teams || [];
  const reviewCycles = dashboardData?.reviewCycles || [];
  const pendingActions = dashboardData?.pendingActions || [];
  const aiPipelineStatus = dashboardData?.aiPipelineStatus || {};

  return (
    <div className="space-y-8">
      
      {/* Top Banner & Quick Actions */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl relative overflow-hidden">
        <div className="space-y-2 z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-600 dark:text-purple-300 text-xs font-semibold">
            <Building2 className="w-3.5 h-3.5 text-purple-500" />
            <span>Organization Code: {overview.orgCode || 'ORG-DEV'}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-[var(--color-text-primary)] tracking-tight">
            {overview.organizationName || 'VeriReview AI Organization'}
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)] max-w-xl">
            Enterprise management hub. Monitor review participation, manage RBAC roles, invite team members, and observe zero-hallucination AI pipeline health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 z-10">
          <button
            onClick={onOpenInvitations}
            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            <span>Invite Team Members</span>
          </button>

          <button
            onClick={onNavigateToReviews}
            className="px-4 py-2.5 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] text-xs font-bold rounded-xl border border-[var(--color-border-subtle)] transition-all flex items-center gap-2 cursor-pointer"
          >
            <Repeat className="w-4 h-4 text-indigo-500" />
            <span>Review Cycles</span>
          </button>

          {onNavigateToSettings && (
            <button
              onClick={onNavigateToSettings}
              className="px-4 py-2.5 bg-[var(--color-interactive-primary)]/10 hover:bg-[var(--color-interactive-primary)]/20 text-[var(--color-interactive-primary)] text-xs font-bold rounded-xl border border-[var(--color-border-accent)] transition-all flex items-center gap-2 cursor-pointer"
            >
              <UserCog className="w-4 h-4 text-[var(--color-interactive-primary)]" />
              <span>Admin Settings</span>
            </button>
          )}
        </div>
      </div>

      {actionMsg && (
        <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-200 text-xs rounded-xl flex items-center justify-between">
          <span>{actionMsg}</span>
          <button onClick={() => setActionMsg(null)} className="font-bold cursor-pointer">×</button>
        </div>
      )}

      {/* Primary Navigation Tabs */}
      <div className="flex border-b border-[var(--color-border-subtle)] gap-6 overflow-x-auto text-xs font-bold text-[var(--color-text-secondary)]">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'overview' ? 'border-purple-500 text-purple-600 dark:text-purple-300' : 'border-transparent hover:text-[var(--color-text-primary)]'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Overview & Health</span>
        </button>

        <button
          onClick={() => setActiveTab('employees')}
          className={`pb-3 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'employees' ? 'border-purple-500 text-purple-600 dark:text-purple-300' : 'border-transparent hover:text-[var(--color-text-primary)]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Employees ({employees.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('departments')}
          className={`pb-3 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'departments' ? 'border-purple-500 text-purple-600 dark:text-purple-300' : 'border-transparent hover:text-[var(--color-text-primary)]'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Departments ({departments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('teams')}
          className={`pb-3 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'teams' ? 'border-purple-500 text-purple-600 dark:text-purple-300' : 'border-transparent hover:text-[var(--color-text-primary)]'
          }`}
        >
          <Users className="w-4 h-4 text-indigo-500" />
          <span>Teams ({teams.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('reviews')}
          className={`pb-3 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'reviews' ? 'border-purple-500 text-purple-600 dark:text-purple-300' : 'border-transparent hover:text-[var(--color-text-primary)]'
          }`}
        >
          <Repeat className="w-4 h-4" />
          <span>Review Cycles ({reviewCycles.length})</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & HEALTH */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          
          {/* Workspace Setup Checklist */}
          {(employees.length <= 1 || departments.length === 0 || teams.length === 0 || reviewCycles.length === 0) && (
            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                    <span>Workspace Setup Checklist</span>
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    Complete these key onboarding milestones to initialize 360° performance governance for your organization.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-[var(--color-interactive-primary)] bg-[var(--color-interactive-primary)]/10 border border-[var(--color-border-accent)] px-3 py-1 rounded-full">
                  {[
                    true,
                    employees.length > 1,
                    departments.length > 0,
                    teams.length > 0,
                    true,
                    reviewCycles.length > 0
                  ].filter(Boolean).length} / 6 Complete
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Milestone 1: Org Created */}
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                      ✓
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[var(--color-text-primary)]">Organization Created</div>
                      <div className="text-[10px] text-emerald-600 dark:text-emerald-400">{overview.organizationName || 'Active Workspace'}</div>
                    </div>
                  </div>
                </div>

                {/* Milestone 2: Import / Invite Employees */}
                <div className={`p-3 border rounded-xl flex items-center justify-between ${
                  employees.length > 1 ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-[var(--color-bg-card)] border-[var(--color-border-subtle)]'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                      employees.length > 1 ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] border border-[var(--color-border-subtle)]'
                    }`}>
                      {employees.length > 1 ? '✓' : '□'}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[var(--color-text-primary)]">Import Employees</div>
                      <div className="text-[10px] text-[var(--color-text-secondary)]">{employees.length} employee record(s)</div>
                    </div>
                  </div>
                  {employees.length <= 1 && (
                    <button onClick={onOpenInvitations} className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] rounded-lg transition-all cursor-pointer">
                      Invite
                    </button>
                  )}
                </div>

                {/* Milestone 3: Create Departments */}
                <div className={`p-3 border rounded-xl flex items-center justify-between ${
                  departments.length > 0 ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-[var(--color-bg-card)] border-[var(--color-border-subtle)]'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                      departments.length > 0 ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] border border-[var(--color-border-subtle)]'
                    }`}>
                      {departments.length > 0 ? '✓' : '□'}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[var(--color-text-primary)]">Create Departments</div>
                      <div className="text-[10px] text-[var(--color-text-secondary)]">{departments.length} department(s)</div>
                    </div>
                  </div>
                  {departments.length === 0 && (
                    <button onClick={() => setActiveTab('departments')} className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] rounded-lg transition-all cursor-pointer">
                      Create
                    </button>
                  )}
                </div>

                {/* Milestone 4: Create Teams */}
                <div className={`p-3 border rounded-xl flex items-center justify-between ${
                  teams.length > 0 ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-[var(--color-bg-card)] border-[var(--color-border-subtle)]'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                      teams.length > 0 ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] border border-[var(--color-border-subtle)]'
                    }`}>
                      {teams.length > 0 ? '✓' : '□'}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[var(--color-text-primary)]">Create Teams</div>
                      <div className="text-[10px] text-[var(--color-text-secondary)]">{teams.length} team(s)</div>
                    </div>
                  </div>
                  {teams.length === 0 && (
                    <button onClick={() => setActiveTab('teams')} className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] rounded-lg transition-all cursor-pointer">
                      Create
                    </button>
                  )}
                </div>

                {/* Milestone 5: Configure Review Policies */}
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                      ✓
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[var(--color-text-primary)]">Configure Review Policies</div>
                      <div className="text-[10px] text-emerald-600 dark:text-emerald-400">Quarterly 360° Default</div>
                    </div>
                  </div>
                </div>

                {/* Milestone 6: Launch First Review Cycle */}
                <div className={`p-3 border rounded-xl flex items-center justify-between ${
                  reviewCycles.length > 0 ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-[var(--color-bg-card)] border-[var(--color-border-subtle)]'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                      reviewCycles.length > 0 ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] border border-[var(--color-border-subtle)]'
                    }`}>
                      {reviewCycles.length > 0 ? '✓' : '□'}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[var(--color-text-primary)]">Launch Review Cycle</div>
                      <div className="text-[10px] text-[var(--color-text-secondary)]">{reviewCycles.length} cycle(s) launched</div>
                    </div>
                  </div>
                  {reviewCycles.length === 0 && (
                    <button onClick={onNavigateToReviews} className="px-2.5 py-1 bg-[var(--color-interactive-primary)] hover:opacity-90 text-slate-950 font-bold text-[11px] rounded-lg transition-all cursor-pointer">
                      Launch
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-2">
              <span className="text-[11px] font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider block">Total Employees</span>
              <div className="text-3xl font-black text-[var(--color-text-primary)]">{overview.totalEmployees}</div>
              <span className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">{overview.totalManagers} Managers/Owners</span>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-2">
              <span className="text-[11px] font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider block">Departments</span>
              <div className="text-3xl font-black text-[var(--color-text-primary)]">{overview.totalDepartments}</div>
              <span className="text-[11px] text-indigo-500 font-semibold">Active structure</span>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-2">
              <span className="text-[11px] font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider block">Review Cycles</span>
              <div className="text-3xl font-black text-[var(--color-text-primary)]">{overview.activeReviewCycles}</div>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">Under evaluation</span>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-2">
              <span className="text-[11px] font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider block">AI Grounding Score</span>
              <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{(health.averageConfidence * 100).toFixed(0)}%</div>
              <span className="text-[11px] text-[var(--color-text-secondary)]">Zero-hallucination verified</span>
            </div>
          </div>

          {/* AI Pipeline Status */}
          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
              <div>
                <h3 className="text-base font-extrabold text-[var(--color-text-primary)]">AI Pipeline Health & Operational Status</h3>
                <p className="text-xs text-[var(--color-text-secondary)]">Live monitoring of the 5-stage VeriReview AI architecture.</p>
              </div>
              <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded-full flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>All Agents Online</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(aiPipelineStatus).map(([agentKey, agentVal]: [string, any]) => (
                <div key={agentKey} className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-300">{agentKey} AGENT</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 rounded">
                      {agentVal.status}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{agentVal.message}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Pending Actions */}
          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[var(--color-text-primary)]">Pending Organization Actions ({pendingActions.length})</h3>
            
            {pendingActions.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--color-text-secondary)] bg-[var(--color-bg-card)] rounded-2xl">
                No pending actions. All invitations and review cycles are up to date!
              </div>
            ) : (
              <div className="space-y-2">
                {pendingActions.map((action: any, idx: number) => (
                  <div key={idx} className="p-3 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[var(--color-text-primary)]">{action.title}</div>
                      <div className="text-[11px] text-[var(--color-text-secondary)]">{action.subtitle}</div>
                    </div>
                    <button
                      onClick={action.type === 'INVITATION' ? onOpenInvitations : onNavigateToReviews}
                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-lg text-xs cursor-pointer"
                    >
                      Action
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 2: EMPLOYEES & ROLES */}
      {activeTab === 'employees' && (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 md:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div>
              <h3 className="text-base font-extrabold text-[var(--color-text-primary)]">Organization Employees</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">Manage user roles and department allocations.</p>
            </div>

            <button
              onClick={onOpenInvitations}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Invite Member</span>
            </button>
          </div>

          {employees.length === 0 ? (
            <div className="p-12 text-center text-xs text-[var(--color-text-secondary)] bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)] space-y-3">
              <Users className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
              <p className="font-bold text-[var(--color-text-primary)]">No employees found in this organization yet</p>
              <p>Invite employees or managers to get started with VeriReview AI.</p>
              <button onClick={onOpenInvitations} className="px-4 py-2 bg-purple-600 text-white font-bold rounded-xl text-xs cursor-pointer">
                Send Invitation
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[var(--color-text-secondary)]">
                <thead className="bg-[var(--color-bg-card)] text-[var(--color-text-muted)] uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3 rounded-l-xl">Employee</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Role</th>
                    <th className="p-3 rounded-r-xl text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {employees.map((emp: any) => (
                    <tr key={emp.id} className="hover:bg-[var(--color-bg-elevated)] transition-colors">
                      <td className="p-3 font-bold text-[var(--color-text-primary)]">{emp.full_name}</td>
                      <td className="p-3 text-[var(--color-text-secondary)]">{emp.email}</td>
                      <td className="p-3 text-[var(--color-text-secondary)]">{emp.department_name}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          emp.role === 'OWNER' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-300 border-purple-500/30' :
                          emp.role === 'HR_ADMIN' ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/30' :
                          emp.role === 'MANAGER' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border-blue-500/30' :
                          'bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)]'
                        }`}>
                          {emp.role}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {(currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN') && (
                          selectedRoleUser === emp.id ? (
                            <div className="inline-flex items-center gap-1">
                              <select
                                value={newRole}
                                onChange={e => setNewRole(e.target.value)}
                                className="px-2 py-1 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded text-xs text-[var(--color-text-primary)]"
                              >
                                <option value="EMPLOYEE">EMPLOYEE</option>
                                <option value="MANAGER">MANAGER</option>
                                <option value="HR_ADMIN">HR_ADMIN</option>
                                <option value="OWNER">OWNER</option>
                              </select>
                              <button onClick={() => handleRoleChange(emp.id)} className="px-2 py-1 bg-emerald-600 text-white font-bold rounded text-xs cursor-pointer">Save</button>
                              <button onClick={() => setSelectedRoleUser(null)} className="px-2 py-1 bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] rounded text-xs cursor-pointer">Cancel</button>
                            </div>
                          ) : (
                            <button
                              onClick={() => { setSelectedRoleUser(emp.id); setNewRole(emp.role); }}
                              className="text-purple-500 hover:text-purple-400 font-bold underline cursor-pointer"
                            >
                              Change Role
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DEPARTMENTS */}
      {activeTab === 'departments' && (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 md:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div>
              <h3 className="text-base font-extrabold text-[var(--color-text-primary)]">Departments Directory</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">Organizational units for review feedback routing.</p>
            </div>
          </div>

          {departments.length === 0 ? (
            <div className="p-12 text-center text-xs text-[var(--color-text-secondary)] bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)] space-y-3">
              <Building2 className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
              <p className="font-bold text-[var(--color-text-primary)]">No departments found</p>
              <p>Add departments to categorize feedback collections.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {departments.map((dept: any) => (
                <div key={dept.id} className="p-5 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-[var(--color-text-primary)] text-sm">{dept.name}</h4>
                    <span className="px-2 py-0.5 bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] text-[10px] rounded font-bold">
                      {dept.employee_count || 0} Members
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)]">{dept.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TEAMS */}
      {activeTab === 'teams' && (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 md:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div>
              <h3 className="text-base font-extrabold text-[var(--color-text-primary)]">Teams Directory</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">Cross-functional groups and working teams across departments.</p>
            </div>
          </div>

          {teams.length === 0 ? (
            <div className="p-12 text-center text-xs text-[var(--color-text-secondary)] bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)] space-y-3">
              <Users className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
              <p className="font-bold text-[var(--color-text-primary)]">No teams found</p>
              <p>Create teams to group employees for targeted review workflows.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {teams.map((team: any) => (
                <div key={team.id} className="p-5 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-[var(--color-text-primary)] text-sm">{team.name}</h4>
                    <span className="px-2 py-0.5 bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] text-[10px] rounded font-bold">
                      {team.member_count || 0} Members
                    </span>
                  </div>
                  <div className="text-[10px] text-indigo-500 font-semibold">{team.department_name}</div>
                  <p className="text-xs text-[var(--color-text-secondary)]">{team.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: REVIEW CYCLES */}
      {activeTab === 'reviews' && (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 md:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div>
              <h3 className="text-base font-extrabold text-[var(--color-text-primary)]">Active & Historical Review Cycles</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">AI-powered performance review execution tracking.</p>
            </div>

            <button
              onClick={onNavigateToReviews}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <span>Go to Reviews</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          {reviewCycles.length === 0 ? (
            <div className="p-12 text-center text-xs text-[var(--color-text-secondary)] bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)] space-y-3">
              <Repeat className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
              <p className="font-bold text-[var(--color-text-primary)]">No review cycles created yet</p>
              <p>Navigate to the Review Cycles module to launch your first performance evaluation.</p>
              <button onClick={onNavigateToReviews} className="px-4 py-2 bg-purple-600 text-white font-bold rounded-xl text-xs cursor-pointer">
                Launch Review Cycle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviewCycles.map((cycle: any) => (
                <div key={cycle.id} className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-[var(--color-text-primary)] text-sm">{cycle.review_period}</div>
                    <div className="text-[11px] text-[var(--color-text-secondary)]">Employee ID: {cycle.employee_id}</div>
                  </div>
                  <span className="px-3 py-1 bg-purple-500/10 border border-purple-500/30 text-purple-600 dark:text-purple-300 font-bold rounded-full text-[10px]">
                    {cycle.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
