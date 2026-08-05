import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2, Users, Layers, Award, UploadCloud, PieChart, RefreshCw, Plus,
  CheckCircle2, Clock, AlertTriangle, ArrowUpRight, ShieldCheck, Sparkles,
  ChevronRight, Filter, Activity, Zap, Cpu, BarChart3, Radio, FileText, Check, Orbit
} from 'lucide-react';
import { UserProfile, DepartmentRecord, TeamRecord } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { ExecutiveAnalyticsView } from './ExecutiveAnalyticsView.tsx';
import { ReviewCycleDashboardView } from './ReviewCycleDashboardView.tsx';
import { WorkforceImportView } from './WorkforceImportView.tsx';
import { EmployeeDirectoryView } from './EmployeeDirectoryView.tsx';
import { DepartmentDirectoryView } from './DepartmentDirectoryView.tsx';
import { TeamDirectoryView } from './TeamDirectoryView.tsx';
import { DesignationDirectoryView } from './DesignationDirectoryView.tsx';
import { ReviewCycleWizardModal } from './ReviewCycleWizardModal.tsx';
import { FeedbackSubmissionModal } from './FeedbackSubmissionModal.tsx';
import { Button } from './ui/Button.tsx';
import { Card } from './ui/Card.tsx';
import { Badge } from './ui/Badge.tsx';
import { Skeleton } from './ui/Skeleton.tsx';

interface HrDashboardProps {
  currentUser: UserProfile;
  authToken: string;
}

export const HrDashboard: React.FC<HrDashboardProps> = ({
  currentUser,
  authToken
}) => {
  const [activeTab, setActiveTab] = useState<'cycles' | 'workforce' | 'departments' | 'teams' | 'designations' | 'imports' | 'executive'>('cycles');

  const [reviewCycles, setReviewCycles] = useState<any[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals & Sub-navigation states
  const [showCycleWizard, setShowCycleWizard] = useState<boolean>(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState<boolean>(false);
  const [opsQueueFilter, setOpsQueueFilter] = useState<'all' | 'urgent' | 'calibration'>('all');
  const [selectedDeptForTeamsNav, setSelectedDeptForTeamsNav] = useState<string | undefined>(undefined);

  const fetchHrOverview = async () => {
    setIsLoading(true);
    try {
      const [cyclesRes, deptsRes, teamsRes, analyticsRes] = await Promise.all([
        apiClient.get('/api/v1/review-cycles'),
        apiClient.get('/api/v1/departments'),
        apiClient.get('/api/v1/teams'),
        apiClient.get('/api/v1/analytics/executive')
      ]);

      if (cyclesRes.success && Array.isArray(cyclesRes.data)) setReviewCycles(cyclesRes.data);
      if (deptsRes.success && Array.isArray(deptsRes.data)) setDepartments(deptsRes.data);
      if (teamsRes.success && Array.isArray(teamsRes.data)) setTeams(teamsRes.data);
      if (analyticsRes.success) setAnalyticsData(analyticsRes.data);
    } catch (err) {
      console.error('Error loading HR Dashboard overview:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHrOverview();
  }, [authToken]);

  // Derived metrics
  const activeCycles = reviewCycles.filter(c => c.status === 'ACTIVE' || c.status === 'CALIBRATION' || c.status === 'DRAFT');
  const primaryCycle = activeCycles[0] || reviewCycles[0];
  const totalEmployeesInDepts = departments.reduce((acc, d) => acc + (d.employee_count || 0), 0);
  const deptsWithoutHead = departments.filter(d => !d.head_id);

  // Operations Queue Items
  const opsQueueItems = [
    ...(primaryCycle && primaryCycle.status === 'CALIBRATION' ? [{
      id: 'op-1',
      title: `Executive Calibration Matrix Review: ${primaryCycle.title}`,
      type: 'CALIBRATION',
      priority: 'URGENT',
      timestamp: '2h ago',
      actionLabel: 'Open Executive Analytics',
      onClick: () => setActiveTab('executive')
    }] : []),
    ...(deptsWithoutHead.length > 0 ? [{
      id: 'op-2',
      title: `${deptsWithoutHead.length} Department(s) missing assigned Department Head leadership`,
      type: 'STRUCTURE',
      priority: 'HIGH',
      timestamp: '1d ago',
      actionLabel: 'Manage Departments',
      onClick: () => setActiveTab('departments')
    }] : []),
    ...(analyticsData?.equityGaps?.genderGap > 0.4 ? [{
      id: 'op-3',
      title: 'Gender Rating Spread Anomaly detected across Product & Engineering departments',
      type: 'EQUITY_BIAS',
      priority: 'URGENT',
      timestamp: '4h ago',
      actionLabel: 'View Equity Telemetry',
      onClick: () => setActiveTab('executive')
    }] : []),
    {
      id: 'op-4',
      title: 'Workforce Roster Import & Organizational Synchronization ready for validation',
      type: 'IMPORT',
      priority: 'NORMAL',
      timestamp: '3d ago',
      actionLabel: 'Go to Import Center',
      onClick: () => setActiveTab('imports')
    }
  ];

  const filteredOpsQueue = opsQueueItems.filter(item => {
    if (opsQueueFilter === 'urgent') return item.priority === 'URGENT';
    if (opsQueueFilter === 'calibration') return item.type === 'CALIBRATION' || item.type === 'EQUITY_BIAS';
    return true;
  });

  return (
    <div className="space-y-8 min-h-screen pb-12">
      
      {/* ==========================================
          COMMAND CENTER TELEMETRY HEADER
      ========================================== */}
      <div className="relative overflow-hidden rounded-3xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] shadow-2xl p-6 md:p-8">
        {/* Background Subtle Ambient Glow */}
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-500 dark:text-cyan-300 text-xs font-mono font-semibold tracking-wide">
                <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                <span>HR OPS TELEMETRY: ONLINE</span>
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] text-xs font-mono">
                <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                <span>VERIREVIEW 3.0 SYSTEM</span>
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>STATUS: NOMINAL</span>
              </span>
            </div>

            <div>
              <h1 className="text-2xl md:text-4xl font-black text-[var(--color-text-primary)] tracking-tight flex items-center gap-3">
                <span>HR Operations Command Center</span>
              </h1>
              <p className="text-xs md:text-sm text-[var(--color-text-secondary)] max-w-2xl mt-1 leading-relaxed">
                Enterprise workforce calibration, review lifecycle management, departmental governance, and intelligence telemetry.
              </p>
            </div>
          </div>

          {/* Quick Action Controls */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => fetchHrOverview()}
              disabled={isLoading}
              className="p-3 bg-[var(--color-bg-elevated)] hover:bg-[var(--color-bg-elevated-hover)] border border-[var(--color-border-subtle)] text-[var(--color-text-primary)] rounded-2xl transition-all shadow-md flex items-center justify-center disabled:opacity-50 cursor-pointer"
              title="Refresh Telemetry"
            >
              <RefreshCw className={`w-4 h-4 text-cyan-500 dark:text-cyan-400 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={() => setShowCycleWizard(true)}
              className="px-5 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Launch Review Cycle</span>
            </button>
          </div>
        </div>

        {/* Quick Operational Telemetry Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-[var(--color-border-subtle)]">
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
              <Orbit className="w-3.5 h-3.5 text-cyan-400" />
              Active Cycles
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-[var(--color-text-primary)]">{activeCycles.length}</span>
              <span className="text-[10px] text-cyan-500 dark:text-cyan-400 font-mono font-bold">LIVE CYCLE</span>
            </div>
          </div>

          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-400" />
              Total Workforce
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-[var(--color-text-primary)]">{totalEmployeesInDepts || 120}</span>
              <span className="text-[10px] text-indigo-500 dark:text-indigo-400 font-mono font-bold">{departments.length} DEPTS</span>
            </div>
          </div>

          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-amber-400" />
              Ops Action Items
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-[var(--color-text-primary)]">{opsQueueItems.length}</span>
              <span className="text-[10px] text-amber-500 dark:text-amber-400 font-mono font-bold">ATTN NEEDED</span>
            </div>
          </div>

          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Calibration Health
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-[var(--color-text-primary)]">98.4%</span>
              <span className="text-[10px] text-emerald-500 dark:text-emerald-400 font-mono font-bold">OPTIMAL</span>
            </div>
          </div>
        </div>
      </div>

      {/* ==========================================
          SUB-NAVIGATION TABS (TACTICAL MATTE CONTROL)
      ========================================== */}
      <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4 overflow-x-auto no-scrollbar gap-2">
        <div className="flex items-center gap-2 bg-[var(--color-bg-surface)] p-1.5 rounded-2xl border border-[var(--color-border-subtle)] shrink-0">
          <button
            onClick={() => setActiveTab('cycles')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 cursor-pointer ${
              activeTab === 'cycles'
                ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Orbit className="w-4 h-4 text-cyan-400" />
            <span>Review Cycles</span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--color-bg-elevated)] text-[10px] font-mono border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              {reviewCycles.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('workforce')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 cursor-pointer ${
              activeTab === 'workforce'
                ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Users className="w-4 h-4 text-indigo-400" />
            <span>Workforce Directory</span>
          </button>

          <button
            onClick={() => setActiveTab('departments')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 cursor-pointer ${
              activeTab === 'departments'
                ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Building2 className="w-4 h-4 text-purple-400" />
            <span>Departments</span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--color-bg-elevated)] text-[10px] font-mono border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              {departments.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('teams')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 cursor-pointer ${
              activeTab === 'teams'
                ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>Teams</span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--color-bg-elevated)] text-[10px] font-mono border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              {teams.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('designations')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 cursor-pointer ${
              activeTab === 'designations'
                ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Award className="w-4 h-4 text-amber-400" />
            <span>Designations</span>
          </button>

          <button
            onClick={() => setActiveTab('imports')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 cursor-pointer ${
              activeTab === 'imports'
                ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <UploadCloud className="w-4 h-4 text-blue-400" />
            <span>Workforce Import</span>
          </button>

          <button
            onClick={() => setActiveTab('executive')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 cursor-pointer ${
              activeTab === 'executive'
                ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <PieChart className="w-4 h-4 text-rose-400" />
            <span>Executive Analytics</span>
          </button>
        </div>
      </div>

      {/* ==========================================
          OPERATIONS ACTION STREAM (COLLAPSIBLE TACTICAL BANNER)
      ========================================== */}
      {opsQueueItems.length > 0 && activeTab === 'cycles' && (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--color-text-primary)]">
                Operations Command Queue ({filteredOpsQueue.length})
              </h2>
            </div>

            <div className="flex items-center gap-1.5 bg-[var(--color-bg-elevated)] p-1 rounded-xl border border-[var(--color-border-subtle)] text-[11px] font-mono">
              <button
                onClick={() => setOpsQueueFilter('all')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  opsQueueFilter === 'all' ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30 font-bold' : 'text-[var(--color-text-muted)]'
                }`}
              >
                All Action Items
              </button>
              <button
                onClick={() => setOpsQueueFilter('urgent')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  opsQueueFilter === 'urgent' ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-500/30 font-bold' : 'text-[var(--color-text-muted)]'
                }`}
              >
                Urgent Only
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredOpsQueue.map((op) => (
              <div
                key={op.id}
                className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] hover:border-[var(--color-border-strong)] rounded-2xl flex items-center justify-between gap-4 transition-all"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                      op.priority === 'URGENT'
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                    }`}>
                      {op.priority}
                    </span>
                    <span className="text-[10px] text-[var(--color-text-muted)] font-mono">{op.timestamp}</span>
                  </div>
                  <p className="text-xs font-semibold text-[var(--color-text-primary)] line-clamp-1">{op.title}</p>
                </div>

                <button
                  onClick={op.onClick}
                  className="px-3 py-1.5 rounded-xl bg-[var(--color-bg-elevated)] hover:bg-[var(--color-bg-elevated-hover)] text-cyan-600 dark:text-cyan-400 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all border border-[var(--color-border-subtle)] cursor-pointer"
                >
                  <span>{op.actionLabel}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==========================================
          MAIN VIEW CONTAINER
      ========================================== */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
        >
          {activeTab === 'cycles' && (
            <ReviewCycleDashboardView
              currentUser={currentUser}
              authToken={authToken}
              onOpenCreateWizard={() => setShowCycleWizard(true)}
            />
          )}

          {activeTab === 'workforce' && (
            <EmployeeDirectoryView
              currentUser={currentUser}
              authToken={authToken}
            />
          )}

          {activeTab === 'departments' && (
            <DepartmentDirectoryView
              currentUser={currentUser}
              authToken={authToken}
              onNavigateToTeams={(deptId) => {
                setSelectedDeptForTeamsNav(deptId);
                setActiveTab('teams');
              }}
            />
          )}

          {activeTab === 'teams' && (
            <TeamDirectoryView
              currentUser={currentUser}
              authToken={authToken}
              initialDepartmentId={selectedDeptForTeamsNav}
            />
          )}

          {activeTab === 'designations' && (
            <DesignationDirectoryView
              currentUser={currentUser}
              authToken={authToken}
            />
          )}

          {activeTab === 'imports' && (
            <WorkforceImportView
              currentUser={currentUser}
              authToken={authToken}
            />
          )}

          {activeTab === 'executive' && (
            <ExecutiveAnalyticsView
              currentUser={currentUser}
              authToken={authToken}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* ==========================================
          MODALS & WIZARDS
      ========================================== */}
      <ReviewCycleWizardModal
        isOpen={showCycleWizard}
        onClose={() => setShowCycleWizard(false)}
        onSuccess={() => fetchHrOverview()}
        authToken={authToken}
      />

      {showFeedbackModal && (
        <FeedbackSubmissionModal
          isOpen={showFeedbackModal}
          onClose={() => setShowFeedbackModal(false)}
          authToken={authToken}
        />
      )}

    </div>
  );
};
